export const OLLAMA_CONFIG = {
  endpoint: process.env.OLLAMA_ENDPOINT || 'http://127.0.0.1:11434',
  defaultModel: process.env.OLLAMA_MODEL || 'llama3.1:8b',
  requestTimeoutMs: 90_000,
  statusTimeoutMs: 3_000,
  recommendedModels: [
    {
      name: 'llama3.1:8b',
      label: 'Llama 3.1 8B',
      vram: '~5.5 GB',
      notes: 'Ottimo equilibrio tra precisione tecnica musicale e velocità',
    },
    {
      name: 'qwen2.5:14b',
      label: 'Qwen 2.5 14B',
      vram: '~9.5 GB',
      notes: 'Massima qualità per arrangiamenti complessi, testi e JSON pulito',
    },
    {
      name: 'qwen2.5:7b',
      label: 'Qwen 2.5 7B',
      vram: '~4.8 GB',
      notes: 'Veloce e molto preciso sui metatag Suno/Udio',
    },
    {
      name: 'mistral:7b',
      label: 'Mistral 7B',
      vram: '~4.5 GB',
      notes: 'Compatto e scattante su GPU da 6-8 GB',
    },
    {
      name: 'gemma2:9b',
      label: 'Gemma 2 9B',
      vram: '~6.0 GB',
      notes: 'Molto creativo su testi e atmosfere elettroniche',
    },
  ],
};
