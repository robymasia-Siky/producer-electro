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
from peft import LoraConfig, AutoPeftModelForCausalLM, prepare_model_for_kbit_training
from trl import SFTConfig, SFTTrainer


def main():
    parser = argparse.ArgumentParser(description="Train Producer Electro QLoRA model")
    parser.add_argument("--model", default="XHToken/Spark-X2.6-4B", help="Base HF model ID (producer-ai base)")
    parser.add_argument("--dataset", default="dataset/producer-master-qlora.jsonl", help="ChatML JSONL path")
    parser.add_argument("--epochs", type=int, default=3, help="Number of training epochs")
    parser.add_argument("--max-seq-len", type=int, default=1024, help="Max token length")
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
    bnb_config = BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_quant_type="nf4",
        bnb_4bit_compute_dtype=torch.bfloat16 if use_bf16 else torch.float16,
        bnb_4bit_use_double_quant=True,
    )

    model = AutoModelForCausalLM.from_pretrained(
        args.model,
        quantization_config=bnb_config,
        device_map="auto",
        trust_remote_code=True,
    )
    model = prepare_model_for_kbit_training(model)

    lora_config = LoraConfig(
        r=16,
        lora_alpha=32,
        lora_dropout=0.05,
        bias="none",
        task_type="CAUSAL_LM",
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
    )

    adapter_dir = os.path.join("models", "producer-qlora-adapter")
    merged_dir = os.path.join("models", "producer-qlora-merged")
    os.makedirs("models", exist_ok=True)

    sft_args = SFTConfig(
        output_dir=adapter_dir,
        num_train_epochs=args.epochs,
        per_device_train_batch_size=1,
        gradient_accumulation_steps=8,
        learning_rate=2e-4,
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
        peft_config=lora_config,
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

    modelfile_path = "Modelfile.producer-qlora"
    system_block = ""
    if os.path.exists("Modelfile.producer-ai"):
        with open("Modelfile.producer-ai", "r", encoding="utf-8") as base_mf:
            raw_mf = base_mf.read()
            sys_idx = raw_mf.find('SYSTEM """')
            if sys_idx != -1:
                system_block = "\n" + raw_mf[sys_idx:].strip() + "\n"

    with open(modelfile_path, "w", encoding="utf-8") as mf:
        mf.write(f"FROM ./{merged_dir.replace(os.sep, '/')}\n")
        mf.write("PARAMETER temperature 0.65\n")
        mf.write("PARAMETER top_p 0.9\n")
        mf.write("PARAMETER repeat_penalty 1.1\n")
        mf.write("PARAMETER num_ctx 8192\n")
        if system_block:
            mf.write(system_block)
    print(f"[OK] Creato {modelfile_path}. Ora puoi eseguire: ollama create producer-ai -f {modelfile_path}")


if __name__ == "__main__":
    main()
