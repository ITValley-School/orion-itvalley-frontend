export type OrionModule = {
	id: string;
	group: 'Core' | 'Media' | 'Integrations' | 'AI';
	title: string;
	description: string;
	endpoints: string[];
	status: 'ready' | 'beta';
	actionLabel: string;
};

export const orionModules: OrionModule[] = [
	{
		id: 'drive-to-transcription',
		group: 'Core',
		title: 'Drive -> Transcricao',
		description: 'Seleciona video do Google Drive e inicia pipeline de transcricao no Azure Index AI.',
		endpoints: ['/api/google/files-list', '/transcribe/file/{file_id}', '/transcribe/status/{instance_id}'],
		status: 'ready',
		actionLabel: 'Iniciar fluxo'
	},
	{
		id: 'durable-orchestration',
		group: 'Core',
		title: 'Durable Orchestration',
		description: 'Orquestra transferencia e transcricao de arquivos/pastas com status e cancelamento.',
		endpoints: ['/durable/google-to-azure/folders', '/durable/status/{instance_id}'],
		status: 'ready',
		actionLabel: 'Abrir orchestrator'
	},
	{
		id: 'azure-datalake',
		group: 'Media',
		title: 'Azure Data Lake',
		description: 'Upload, listagem, download e geracao de SAS para arquivos de media.',
		endpoints: ['/api/azure-datalake/upload-chunks', '/api/azure-datalake/listContainers'],
		status: 'ready',
		actionLabel: 'Gerenciar arquivos'
	},
	{
		id: 'video-indexer',
		group: 'Media',
		title: 'Azure Video Indexer',
		description: 'Upload de video, obtencao de transcricao e processamento em lote por IDs.',
		endpoints: ['/api/azurevideoia/upload_via_url', '/api/azurevideoia/get-transcription/{video_id}'],
		status: 'ready',
		actionLabel: 'Enviar video'
	},
	{
		id: 'youtube-transcription',
		group: 'Media',
		title: 'YouTube Transcription',
		description: 'Transcricao por metodos direto, TV client, fallback por audio e modo avancado.',
		endpoints: ['/api/youtube/transcription', '/api/youtube/transcription/tv'],
		status: 'beta',
		actionLabel: 'Testar youtube'
	},
	{
		id: 'openai-suite',
		group: 'AI',
		title: 'OpenAI Suite',
		description: 'Assistants, Chat, Whisper, TTS e analise de imagens no mesmo hub.',
		endpoints: ['/api/openai/assistants', '/api/openai/chat', '/api/openai/whisper'],
		status: 'ready',
		actionLabel: 'Abrir IA'
	},
	{
		id: 'firecrawl',
		group: 'Integrations',
		title: 'Firecrawl Scrape',
		description: 'Scraping de paginas para markdown estruturado e uso em agentes.',
		endpoints: ['/api/firecrawl/scrape'],
		status: 'ready',
		actionLabel: 'Executar scrape'
	},
	{
		id: 'queue-transfer',
		group: 'Integrations',
		title: 'Service Bus Queue',
		description: 'Enfileira jobs de transferencia e indexacao de lotes de videos.',
		endpoints: ['/api/azure-servicebus/send-message', '/api/azure-servicebus/transfer-folder'],
		status: 'ready',
		actionLabel: 'Enfileirar job'
	}
];

