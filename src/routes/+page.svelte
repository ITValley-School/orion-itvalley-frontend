<script lang="ts">
	type MenuView = 'transcrever' | 'datalake' | 'transcricoes';
	type JobStatus = 'pending' | 'completed';

	type DriveVideoFile = {
		id: string;
		name: string;
		duration: string;
		size: string;
		mimeType?: string;
	};

	type DriveFolder = {
		id: string;
		name: string;
		files: DriveVideoFile[];
	};

	type DriveFolderConfig = {
		id: string;
		name: string;
	};

	type TranscriptJob = {
		id: string;
		videoName: string;
		folderName: string;
		requestedAt: string;
		status: JobStatus;
		text?: string;
	};

	const API_BASE_URL = import.meta.env.PUBLIC_ORION_API_BASE_URL ?? 'http://127.0.0.1:8000';
	const DRIVE_FOLDERS_ENV = import.meta.env.PUBLIC_DRIVE_FOLDERS ?? '';

	// Opcional: configurar pastas reais por .env (Nome:ID;Nome:ID).
	const driveFoldersFallback: DriveFolderConfig[] = [];
	const driveFoldersFromEnv: DriveFolderConfig[] = DRIVE_FOLDERS_ENV
		? DRIVE_FOLDERS_ENV.split(';')
				.map((entry: string) => entry.trim())
				.filter(Boolean)
				.map((entry: string) => {
					const [name, id] = entry.split(':');
					return { name: name?.trim() || 'Pasta', id: id?.trim() || '' };
				})
				.filter((folder: DriveFolderConfig) => folder.id)
		: driveFoldersFallback;
	let driveFoldersConfig = $state<DriveFolderConfig[]>(driveFoldersFromEnv);

	const datalakeFolders = ['videos/escola', 'videos/eventos', 'videos/arquivados'];

	let currentView = $state<MenuView>('transcrever');
	let selectedFolderId = $state(driveFoldersFromEnv[0]?.id ?? '');
	let selectedVideoId = $state('');
	let selectedLakePath = $state(datalakeFolders[0]);
	let transcriptFilter = $state<JobStatus>('pending');
	let selectedTranscriptId = $state('');
	let feedback = $state('');
	let dataLakeSentCount = $state(18);
	let realDriveFiles = $state<Record<string, DriveVideoFile[]>>({});
	let isLoadingDriveFiles = $state(false);
	let driveSourceStatus = $state<'realtime' | 'fallback'>('fallback');

	let transcriptJobs = $state<TranscriptJob[]>([
		{
			id: 'TR-10021',
			videoName: 'Workshop IA Janeiro.mp4',
			folderName: 'Eventos',
			requestedAt: '2026-02-20 10:35',
			status: 'pending'
		},
		{
			id: 'TR-10020',
			videoName: 'Introducao ao Python.mp4',
			folderName: 'Aulas',
			requestedAt: '2026-02-19 16:12',
			status: 'completed',
			text: 'Bem-vindos a aula de Python. Hoje vamos entender variaveis, listas e funcoes...'
		}
	]);

	const selectedFolder = $derived(driveFoldersConfig.find((folder) => folder.id === selectedFolderId) ?? null);
	const availableVideos = $derived((realDriveFiles[selectedFolderId] ?? []).filter((file) => isMediaFile(file.name)));
	const selectedVideo = $derived(availableVideos.find((video) => video.id === selectedVideoId) ?? null);
	const filteredTranscripts = $derived(transcriptJobs.filter((job) => job.status === transcriptFilter));
	const selectedTranscript = $derived(
		transcriptJobs.find((job) => job.id === selectedTranscriptId && job.status === 'completed') ?? null
	);
	const pendingCount = $derived(transcriptJobs.filter((job) => job.status === 'pending').length);
	const completedCount = $derived(transcriptJobs.filter((job) => job.status === 'completed').length);
	const totalRequests = $derived(transcriptJobs.length);

	$effect(() => {
		if (!availableVideos.length) return;
		if (!availableVideos.some((video) => video.id === selectedVideoId)) {
			selectedVideoId = availableVideos[0].id;
		}
	});

	$effect(() => {
		if (!driveFoldersConfig.length) return;
		if (!driveFoldersConfig.some((folder) => folder.id === selectedFolderId)) {
			selectedFolderId = driveFoldersConfig[0].id;
		}
	});

	$effect(() => {
		void loadDriveFiles(selectedFolderId);
	});

	$effect(() => {
		if (!filteredTranscripts.length) {
			selectedTranscriptId = '';
			return;
		}
		if (!filteredTranscripts.some((job) => job.id === selectedTranscriptId)) {
			selectedTranscriptId = filteredTranscripts[0].id;
		}
	});

	function requestTranscript() {
		if (!selectedVideo) return;
		const protocol = `TR-${Date.now().toString().slice(-5)}`;
		transcriptJobs = [
			{
				id: protocol,
				videoName: selectedVideo.name,
				folderName: selectedFolder?.name ?? 'Pasta',
				requestedAt: new Date().toLocaleString('pt-BR'),
				status: 'pending'
			},
			...transcriptJobs
		];
		feedback = `Pedido enviado com sucesso. Protocolo ${protocol}.`;
		currentView = 'transcricoes';
		transcriptFilter = 'pending';
	}

	function sendToDataLake() {
		if (!selectedVideo) return;
		dataLakeSentCount += 1;
		feedback = `${selectedVideo.name} enviado para Data Lake em ${selectedLakePath}.`;
	}

	function isMediaFile(fileName: string, mimeType?: string): boolean {
		if (mimeType?.startsWith('video/') || mimeType?.startsWith('audio/')) {
			return true;
		}
		const lower = fileName.toLowerCase();
		const allowedExtensions = [
			'.mp4',
			'.mov',
			'.avi',
			'.mkv',
			'.webm',
			'.m4v',
			'.mp3',
			'.wav',
			'.m4a',
			'.aac',
			'.ogg',
			'.flac'
		];
		return allowedExtensions.some((ext) => lower.endsWith(ext));
	}

	function formatBytes(value?: number): string {
		if (!value || Number.isNaN(value)) return '-';
		const gb = value / (1024 ** 3);
		if (gb >= 1) return `${gb.toFixed(2)} GB`;
		const mb = value / (1024 ** 2);
		return `${mb.toFixed(1)} MB`;
	}

	function formatDurationMillis(value?: number): string {
		if (!value || Number.isNaN(value)) return '-';
		const totalSeconds = Math.floor(value / 1000);
		const hours = Math.floor(totalSeconds / 3600);
		const minutes = Math.floor((totalSeconds % 3600) / 60);
		const seconds = totalSeconds % 60;
		if (hours > 0) {
			return `${hours}h ${minutes.toString().padStart(2, '0')}m ${seconds.toString().padStart(2, '0')}s`;
		}
		return `${minutes}m ${seconds.toString().padStart(2, '0')}s`;
	}

	function sortByName<T extends { name: string }>(items: T[]): T[] {
		return [...items].sort((a, b) =>
			a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' })
		);
	}

	async function loadDriveFiles(folderId: string) {
		if (!folderId) return;
		isLoadingDriveFiles = true;
		try {
			const response = await fetch(
				`${API_BASE_URL}/api/google/files-json/?folder_id=${encodeURIComponent(folderId)}`,
				{ method: 'POST' }
			);
			if (!response.ok) throw new Error(`Erro HTTP ${response.status}`);
			const data = await response.json();
			const files = Array.isArray(data?.files) ? data.files : [];
			realDriveFiles = {
				...realDriveFiles,
				[folderId]: sortByName(
					files
					.map(
						(file: {
							id?: string;
							name?: string;
							mimeType?: string;
							size?: string | number;
							videoMediaMetadata?: { durationMillis?: string | number };
						}) => ({
							id: file.id ?? '',
							name: file.name ?? 'Arquivo sem nome',
							mimeType: file.mimeType,
							duration: formatDurationMillis(Number(file.videoMediaMetadata?.durationMillis ?? 0)),
							size: formatBytes(Number(file.size ?? 0))
						})
					)
					.filter((file: DriveVideoFile) => isMediaFile(file.name, file.mimeType))
				)
			};
			driveSourceStatus = 'realtime';
		} catch (_error) {
			driveSourceStatus = 'fallback';
		} finally {
			isLoadingDriveFiles = false;
		}
	}

	async function loadDriveFolders() {
		try {
			const response = await fetch(`${API_BASE_URL}/api/google/folders-json?page_size=200`);
			if (!response.ok) return;
			const data = await response.json();
			const folders = Array.isArray(data?.folders) ? data.folders : [];
			if (!folders.length) return;
			driveFoldersConfig = sortByName(
				folders
					.map((folder: { id?: string; name?: string }) => ({
						id: folder.id ?? '',
						name: folder.name ?? 'Pasta'
					}))
					.filter((folder: DriveFolderConfig) => folder.id)
			);
			driveSourceStatus = driveFoldersConfig.length ? 'realtime' : 'fallback';
		} catch (_error) {
			driveSourceStatus = driveFoldersConfig.length ? 'realtime' : 'fallback';
		}
	}

	$effect(() => {
		void loadDriveFolders();
	});
</script>

<div class="relative min-h-dvh overflow-hidden bg-[#050505] text-white">
	<div class="orion-stars pointer-events-none absolute inset-0"></div>
	<div class="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-orange-700/15 blur-[120px]"></div>

	<div class="relative z-10 mx-auto flex min-h-dvh w-full max-w-[1440px] flex-col md:flex-row">
		<aside class="grid-dark z-20 w-full border-b border-white/10 bg-[#0a0a0a]/90 p-6 md:sticky md:top-0 md:h-dvh md:w-80 md:border-r md:border-b-0">
			<p class="text-xs uppercase tracking-[0.22em] text-orange-300/85">Orion</p>
			<h1 class="mt-1 text-2xl font-medium">Painel de Operacao</h1>
			<p class="mt-2 text-sm text-neutral-400">Escolha a funcao que voce quer usar.</p>
			<p class="mt-1 text-xs text-neutral-500">
				Drive: {driveSourceStatus === 'realtime' ? 'dados reais' : 'modo fallback'}
			</p>

			<div class="mt-8 space-y-3">
				<button
					class={`w-full rounded-xl border px-4 py-3 text-left transition ${currentView === 'transcrever' ? 'border-orange-400/70 bg-orange-500/20' : 'border-white/10 bg-white/[0.03] hover:border-orange-500/40 hover:bg-orange-500/10'}`}
					onclick={() => (currentView = 'transcrever')}
				>
					<p class="text-sm font-semibold">Transcrever video</p>
					<p class="text-xs text-neutral-400">Escolher no Drive e pedir transcricao</p>
				</button>

				<button
					class={`w-full rounded-xl border px-4 py-3 text-left transition ${currentView === 'datalake' ? 'border-orange-400/70 bg-orange-500/20' : 'border-white/10 bg-white/[0.03] hover:border-orange-500/40 hover:bg-orange-500/10'}`}
					onclick={() => (currentView = 'datalake')}
				>
					<p class="text-sm font-semibold">Enviar para Data Lake</p>
					<p class="text-xs text-neutral-400">Mover video para pasta de armazenamento</p>
				</button>

				<button
					class={`w-full rounded-xl border px-4 py-3 text-left transition ${currentView === 'transcricoes' ? 'border-orange-400/70 bg-orange-500/20' : 'border-white/10 bg-white/[0.03] hover:border-orange-500/40 hover:bg-orange-500/10'}`}
					onclick={() => (currentView = 'transcricoes')}
				>
					<p class="text-sm font-semibold">Minhas transcricoes</p>
					<p class="text-xs text-neutral-400">Pendentes: {pendingCount} • Finalizadas: {completedCount}</p>
				</button>
			</div>

			{#if feedback}
				<div class="mt-6 rounded-xl border border-orange-400/30 bg-orange-500/10 p-3 text-sm text-orange-100">
					{feedback}
				</div>
			{/if}
		</aside>

		<main class="grid-dark flex-1 p-4 md:p-8">
			<section class="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
				<div class="rounded-xl border border-white/10 bg-white/[0.03] p-4 orange-glow">
					<p class="text-xs uppercase tracking-[0.14em] text-neutral-400">Pedidos</p>
					<p class="mt-2 text-3xl font-semibold">{totalRequests}</p>
					<p class="text-xs text-neutral-400">transcricoes solicitadas</p>
				</div>
				<div class="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4">
					<p class="text-xs uppercase tracking-[0.14em] text-amber-200">Pendentes</p>
					<p class="mt-2 text-3xl font-semibold text-amber-100">{pendingCount}</p>
					<p class="text-xs text-amber-100/70">aguardando processamento</p>
				</div>
				<div class="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4">
					<p class="text-xs uppercase tracking-[0.14em] text-emerald-200">Finalizadas</p>
					<p class="mt-2 text-3xl font-semibold text-emerald-100">{completedCount}</p>
					<p class="text-xs text-emerald-100/70">prontas para leitura</p>
				</div>
				<div class="rounded-xl border border-orange-400/30 bg-orange-500/10 p-4">
					<p class="text-xs uppercase tracking-[0.14em] text-orange-200">Data Lake</p>
					<p class="mt-2 text-3xl font-semibold text-orange-100">{dataLakeSentCount}</p>
					<p class="text-xs text-orange-100/70">arquivos enviados</p>
				</div>
			</section>

			{#if currentView === 'transcrever'}
				<section class="rounded-2xl border border-white/10 bg-black/25 p-5 backdrop-blur-xl">
					<h2 class="text-2xl">Transcrever video</h2>
					<p class="mt-1 text-sm text-neutral-400">Selecione a pasta e o video do Google Drive.</p>

					<div class="mt-5 grid gap-4 md:grid-cols-2">
						<label class="space-y-2 text-sm">
							<span class="text-neutral-300">Pasta do Drive</span>
							<select class="w-full rounded-xl border border-white/15 bg-[#111111] px-3 py-2" bind:value={selectedFolderId} disabled={!driveFoldersConfig.length}>
								{#if driveFoldersConfig.length}
									{#each driveFoldersConfig as folder}
										<option value={folder.id}>{folder.name}</option>
									{/each}
								{:else}
									<option value="">Nenhuma pasta carregada</option>
								{/if}
							</select>
						</label>

						<label class="space-y-2 text-sm">
							<span class="text-neutral-300">Video</span>
							<select class="w-full rounded-xl border border-white/15 bg-[#111111] px-3 py-2" bind:value={selectedVideoId} disabled={!availableVideos.length}>
								{#if availableVideos.length}
									{#each availableVideos as video}
										<option value={video.id}>{video.name}</option>
									{/each}
								{:else}
									<option value="">Nenhum video encontrado</option>
								{/if}
							</select>
							{#if isLoadingDriveFiles}
								<p class="text-xs text-neutral-400">Carregando arquivos reais do Drive...</p>
							{/if}
							{#if !driveFoldersConfig.length}
								<p class="text-xs text-amber-300/90">
									Sem pastas reais. Verifique backend/API ou configure `PUBLIC_DRIVE_FOLDERS`.
								</p>
							{/if}
						</label>
					</div>

					{#if selectedVideo}
						<div class="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm">
							<p><strong>Arquivo:</strong> {selectedVideo.name}</p>
							<p class="text-neutral-300">Duracao: {selectedVideo.duration} • Tamanho: {selectedVideo.size}</p>
						</div>
					{/if}

					<button
						class="mt-5 rounded-full border border-orange-300/50 bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2.5 text-sm font-semibold text-[#2b1205] transition hover:brightness-110"
						onclick={requestTranscript}
						disabled={!selectedVideo}
					>
						Solicitar transcricao
					</button>
				</section>
			{/if}

			{#if currentView === 'datalake'}
				<section class="rounded-2xl border border-white/10 bg-black/25 p-5 backdrop-blur-xl">
					<h2 class="text-2xl">Enviar para Data Lake</h2>
					<p class="mt-1 text-sm text-neutral-400">Escolha o video e a pasta de destino no Data Lake.</p>

					<div class="mt-5 grid gap-4 md:grid-cols-2">
						<label class="space-y-2 text-sm">
							<span class="text-neutral-300">Pasta do Drive</span>
							<select class="w-full rounded-xl border border-white/15 bg-[#111111] px-3 py-2" bind:value={selectedFolderId} disabled={!driveFoldersConfig.length}>
								{#if driveFoldersConfig.length}
									{#each driveFoldersConfig as folder}
										<option value={folder.id}>{folder.name}</option>
									{/each}
								{:else}
									<option value="">Nenhuma pasta carregada</option>
								{/if}
							</select>
						</label>

						<label class="space-y-2 text-sm">
							<span class="text-neutral-300">Video</span>
							<select class="w-full rounded-xl border border-white/15 bg-[#111111] px-3 py-2" bind:value={selectedVideoId}>
								{#each availableVideos as video}
									<option value={video.id}>{video.name}</option>
								{/each}
							</select>
						</label>

						<label class="space-y-2 text-sm md:col-span-2">
							<span class="text-neutral-300">Pasta no Data Lake</span>
							<select class="w-full rounded-xl border border-white/15 bg-[#111111] px-3 py-2" bind:value={selectedLakePath}>
								{#each datalakeFolders as path}
									<option value={path}>{path}</option>
								{/each}
							</select>
						</label>
					</div>

					<button
						class="mt-5 rounded-full border border-orange-300/50 bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2.5 text-sm font-semibold text-[#2b1205] transition hover:brightness-110"
						onclick={sendToDataLake}
						disabled={!selectedVideo}
					>
						Enviar para Data Lake
					</button>
				</section>
			{/if}

			{#if currentView === 'transcricoes'}
				<section class="rounded-2xl border border-white/10 bg-black/25 p-5 backdrop-blur-xl">
					<h2 class="text-2xl">Minhas transcricoes</h2>
					<p class="mt-1 text-sm text-neutral-400">Acompanhe pedidos pendentes e abra os finalizados.</p>

					<div class="mt-5 flex gap-2">
						<button
							class={`rounded-full border px-4 py-2 text-xs transition ${transcriptFilter === 'pending' ? 'border-orange-400/70 bg-orange-500/20 text-orange-100' : 'border-white/20 hover:bg-white/10'}`}
							onclick={() => (transcriptFilter = 'pending')}
						>
							Pendentes ({pendingCount})
						</button>
						<button
							class={`rounded-full border px-4 py-2 text-xs transition ${transcriptFilter === 'completed' ? 'border-orange-400/70 bg-orange-500/20 text-orange-100' : 'border-white/20 hover:bg-white/10'}`}
							onclick={() => (transcriptFilter = 'completed')}
						>
							Finalizadas ({completedCount})
						</button>
					</div>

					<div class="mt-5 grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
						<div class="overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">
							{#if filteredTranscripts.length === 0}
								<p class="p-4 text-sm text-neutral-400">
									Nenhuma transcricao nessa lista.
								</p>
							{:else}
								<table class="w-full text-left text-sm">
									<thead class="border-b border-white/10 bg-black/30 text-xs uppercase tracking-[0.12em] text-neutral-400">
										<tr>
											<th class="px-3 py-2">Protocolo</th>
											<th class="px-3 py-2">Video</th>
											<th class="px-3 py-2">Pasta</th>
											<th class="px-3 py-2">Data</th>
										</tr>
									</thead>
									<tbody>
										{#each filteredTranscripts as job}
											<tr
												class={`border-b border-white/5 transition ${selectedTranscriptId === job.id ? 'bg-orange-500/20' : 'hover:bg-white/[0.04]'}`}
											>
												<td class="px-3 py-2 font-medium text-orange-200">
													<button class="text-left" onclick={() => (selectedTranscriptId = job.id)}>
														{job.id}
													</button>
												</td>
												<td class="px-3 py-2">{job.videoName}</td>
												<td class="px-3 py-2 text-neutral-300">{job.folderName}</td>
												<td class="px-3 py-2 text-neutral-400">{job.requestedAt}</td>
											</tr>
										{/each}
									</tbody>
								</table>
							{/if}
						</div>

						<div class="rounded-xl border border-white/10 bg-white/[0.03] p-4">
							{#if transcriptFilter === 'pending'}
								<p class="text-sm text-neutral-300">
									Selecione um item para acompanhar. Quando finalizar, ele aparecera na aba
									<strong> Finalizadas</strong>.
								</p>
							{:else if selectedTranscript}
								<h3 class="text-lg font-semibold">{selectedTranscript.videoName}</h3>
								<p class="mt-1 text-xs text-neutral-400">
									Protocolo {selectedTranscript.id} • {selectedTranscript.requestedAt}
								</p>
								<div class="mt-4 rounded-lg border border-white/10 bg-black/30 p-4 text-sm leading-relaxed text-neutral-100">
									{selectedTranscript.text}
								</div>
							{:else}
								<p class="text-sm text-neutral-400">Selecione uma transcricao finalizada para ler o texto.</p>
							{/if}
						</div>
					</div>
				</section>
			{/if}
		</main>
	</div>
</div>
