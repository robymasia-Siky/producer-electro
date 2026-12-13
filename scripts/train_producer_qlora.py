#!/usr/bin/env python3
"""
Producer Electro — QLoRA 4-bit Trainer for NVIDIA RTX 4060 (8 GB VRAM)
Trains Qwen2.5-3B-Instruct (or 7B) on dataset/producer-master-qlora.jsonl
and exports a merged HuggingFace model + Modelfile for Ollama.
"""

import argparse
import os
import torch
from datasets import load_dataset
from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig
from peft import LoraConfig, PeftModel, AutoPeftModelForCausalLM, prepare_model_for_kbit_training
from trl import SFTConfig, SFTTrainer


def main():
    parser = argparse.ArgumentParser(description="Train Producer Electro QLoRA model")
    parser.add_argument("--model", default="unsloth/Llama-3.2-3B-Instruct", help="Base HF model ID (Llama-3.2-3B-Instruct)")
    parser.add_argument("--dataset", default="dataset/producer-master-qlora.jsonl", help="ChatML JSONL path")
    parser.add_argument("--epochs", type=int, default=3, help="Number of training epochs")
    parser.add_argument("--max-seq-len", type=int, default=1024, help="Max token length")
    parser.add_argument("--fresh", action="store_true", help="Start from fresh LoRA weights instead of continuing existing producer-ai-pro adapter")
    args = parser.parse_args()

    if not torch.cuda.is_available():
        raise RuntimeError("CUDA GPU non rilevata! Verifica i driver NVIDIA e PyTorch CUDA.")

    print(f"[GPU] {torch.cuda.get_device_name(0)} ({torch.cuda.get_device_properties(0).total_memory // (1024**2)} MB)")
    print(f"[MODEL] Base: {args.model}")
    print(f"[DATA] Dataset: {args.dataset}")

    dataset = load_dataset("json", data_files=args.dataset, split="train")
    print(f"[DATA] Righe caricate: {len(dataset)}")

    tokenizer = AutoTokenizer.from_pretrained(args.model, trust_remote_code=True)
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token

    def format_chat(example):
        return {"text": tokenizer.apply_chat_template(example["messages"], tokenize=False, add_generation_prompt=False)}

    dataset = dataset.map(format_chat, remove_columns=dataset.column_names)

    use_bf16 = torch.cuda.is_bf16_supported()
    compute_dtype = torch.bfloat16 if use_bf16 else torch.float16
    bnb_config = BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_quant_type="nf4",
        bnb_4bit_compute_dtype=compute_dtype,
        bnb_4bit_use_double_quant=True,
    )

    model = AutoModelForCausalLM.from_pretrained(
        args.model,
        quantization_config=bnb_config,
        torch_dtype=compute_dtype,
        device_map="auto",
        trust_remote_code=True,
    )
    model = prepare_model_for_kbit_training(model)

    # Fix Spark-X2.6-4B DecoderLayer casting hidden_states to gate_proj.weight.dtype (uint8 in 4-bit QLoRA)
    if hasattr(model, "model") and hasattr(model.model, "layers") and len(model.model.layers) > 0:
        sample_layer = model.model.layers[0]
        if hasattr(sample_layer, "mlp") and hasattr(sample_layer.mlp, "gate_proj"):
            if sample_layer.mlp.gate_proj.weight.dtype == torch.uint8:
                layer_cls = type(sample_layer)
                if not getattr(layer_cls, "_pe_patched", False):
                    def _patched_spark_forward(
                        self,
                        hidden_states,
                        position_embeddings,
                        attention_mask=None,
                        past_key_values=None,
                        cache_position=None,
                        position_ids=None,
                        **kwargs,
                    ):
                        residual = hidden_states
                        hidden_states = self.input_layernorm(hidden_states).to(compute_dtype)
                        hidden_states, _ = self.self_attn(
                            hidden_states=hidden_states,
                            position_embeddings=position_embeddings,
                            attention_mask=attention_mask,
                            past_key_values=past_key_values,
                            cache_position=cache_position,
                            position_ids=position_ids,
                        )
                        hidden_states = residual + hidden_states
                        residual = hidden_states
                        hidden_states = self.post_attention_layernorm(hidden_states).to(compute_dtype)
                        hidden_states = self.mlp(hidden_states)
                        return residual + hidden_states

                    layer_cls.forward = _patched_spark_forward
                    layer_cls._pe_patched = True
                    print("[PATCH] Spark2_5DecoderLayer patched for 4-bit QLoRA compute_dtype")

    # Auto-detect linear module names (supports Spark-X2.6 q_k_v_proj/out_proj AND Qwen/Llama q_proj/k_proj/v_proj)
    candidate_modules = {
        "q_k_v_proj", "out_proj", "g_proj",
        "q_proj", "k_proj", "v_proj", "o_proj",
        "gate_proj", "up_proj", "down_proj",
    }
    found_modules = sorted({
        name.split(".")[-1]
        for name, mod in model.named_modules()
        if name.split(".")[-1] in candidate_modules
    })
    print(f"[LORA] Target modules: {found_modules}")

    adapter_dir = os.path.join("models", "producer-ai-pro-adapter")
    merged_dir = os.path.join("models", "producer-ai-pro-merged")
    os.makedirs("models", exist_ok=True)

    existing_adapter_weights = os.path.join(adapter_dir, "adapter_model.safetensors")
    continuing = (not args.fresh) and os.path.exists(existing_adapter_weights)

    active_lora_config = None
    if continuing:
        print(f"[LORA] Carico l'adapter esistente da {adapter_dir} per CONTINUARE ad addestrare producer-ai-pro!")
        model = PeftModel.from_pretrained(model, adapter_dir, is_trainable=True)
        model.print_trainable_parameters()
    else:
        print("[LORA] Inizializzo nuovo adapter LoRA da zero...")
        active_lora_config = LoraConfig(
            r=16,
            lora_alpha=32,
            lora_dropout=0.05,
            bias="none",
            task_type="CAUSAL_LM",
            target_modules=found_modules or ["q_k_v_proj", "out_proj", "gate_proj", "up_proj", "down_proj"],
        )

    sft_args = SFTConfig(
        output_dir=adapter_dir,
        num_train_epochs=args.epochs,
        per_device_train_batch_size=1,
        gradient_accumulation_steps=8,
        learning_rate=1e-4 if continuing else 2e-4,
        lr_scheduler_type="cosine",
        warmup_ratio=0.05,
        logging_steps=5,
        save_strategy="epoch",
        optim="paged_adamw_8bit",
        bf16=use_bf16,
        fp16=not use_bf16,
        max_length=args.max_seq_len,
        dataset_text_field="text",
        gradient_checkpointing=True,
        report_to="none",
    )

    trainer = SFTTrainer(
        model=model,
        processing_class=tokenizer,
        train_dataset=dataset,
        peft_config=active_lora_config,
        args=sft_args,
    )

    print("[TRAIN] Avvio addestramento QLoRA 4-bit...")
    trainer.train()
    trainer.save_model(adapter_dir)
    tokenizer.save_pretrained(adapter_dir)
    print(f"[OK] Adapter LoRA salvato in {adapter_dir}")

    # Free VRAM before merging
    del trainer
    del model
    torch.cuda.empty_cache()

    print("[MERGE] Unisco adapter LoRA nel modello finale...")
    merged_model = AutoPeftModelForCausalLM.from_pretrained(
        adapter_dir,
        device_map="cpu",
        torch_dtype=torch.float16,
        trust_remote_code=True,
    )
    merged_model = merged_model.merge_and_unload()
    merged_model.save_pretrained(merged_dir, safe_serialization=True)
    tokenizer.save_pretrained(merged_dir)
    print(f"[OK] Modello unito salvato in {merged_dir}")

    modelfile_path = "Modelfile.producer-ai-pro"
    system_block = ""
    source_mf = modelfile_path if os.path.exists(modelfile_path) else "Modelfile.producer-ai"
    if os.path.exists(source_mf):
        with open(source_mf, "r", encoding="utf-8") as base_mf:
            raw_mf = base_mf.read()
            sys_idx = raw_mf.find('SYSTEM """')
            if sys_idx != -1:
                system_block = "\n" + raw_mf[sys_idx:].replace("/no_think\n", "").strip() + "\n"

    with open(modelfile_path, "w", encoding="utf-8") as mf:
        mf.write(f"FROM ./{merged_dir.replace(os.sep, '/')}\n")
        mf.write("PARAMETER temperature 0.65\n")
        mf.write("PARAMETER top_p 0.9\n")
        mf.write("PARAMETER repeat_penalty 1.1\n")
        mf.write("PARAMETER num_ctx 8192\n")
        if system_block:
            mf.write(system_block)
    print(f"[OK] Creato {modelfile_path}. Ora puoi eseguire: ollama create producer-ai-pro -f {modelfile_path}")


if __name__ == "__main__":
    main()
