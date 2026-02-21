<script lang="ts">
	import { orionModules, type OrionModule } from '$lib/mock/orion-modules';

	type DriveVideoFile = {
		id: string;
		name: string;
		duration: string;
		size: string;
		updatedAt: string;
	};

	type DriveFolder = {
		id: string;
		name: string;
		files: DriveVideoFile[];
	};

	const mockedDriveFolders: DriveFolder[] = [
		{
			id: 'folder-aulas-ao-vivo',
			name: 'Aulas ao Vivo',
			files: [
				{
					id: 'video-intro-python',
					name: 'Introducao ao Python - Turma 04.mp4',
					duration: '42 min',
					size: '1.2 GB',
					updatedAt: '2026-02-17'
				},
				{
					id: 'video-clean-architecture',
					name: 'Clean Architecture na Pratica - Modulo 2.mp4',
					duration: '58 min',
					size: '1.6 GB',
					updatedAt: '2026-02-20'
				}
			]
		},
		{
			id: 'folder-gravacoes-eventos',
			name: 'Gravacoes de Eventos',
			files: [
				{
					id: 'video-azure-ai',
					name: 'Workshop Azure AI Index - Janeiro.mp4',
					duration: '1h 14 min',
					size: '2.4 GB',
					updatedAt: '2026-01-28'
				},
				{
					id: 'video-devops',
					name: 'DevOps e Entrega Continua - Painel.mp4',
					duration: '49 min',
					size: '1.1 GB',
					updatedAt: '2026-02-04'
				}
			]
		}
	];

	const menuGroups: OrionModule['group'][] = ['Core', 'Media', 'AI', 'Integrations'];

	let selectedModuleId = $state('drive-to-transcription');
	let selectedFolderId = $state(mockedDriveFolders[0]?.id ?? '');
	let selectedVideoId = $state('');
	let queueMode = $state<'direct' | 'durable'>('durable');
	let submissionStatus = $state<'idle' | 'sent'>('idle');
	let protocolCode = $state('');

	const selectedModule = $derived(
		orionModules.find((module) => module.id === selectedModuleId) ?? orionModules[0]
	);
	const selectedFolder = $derived(
		mockedDriveFolders.find((folder) => folder.id === selectedFolderId) ?? null
	);
	const availableVideos = $derived(selectedFolder?.files ?? []);
	const selectedVideo = $derived(
		availableVideos.find((video) => video.id === selectedVideoId) ?? null
	);
	const healthyModulesCount = $derived(orionModules.filter((module) => module.status === 'ready').length);

	$effect(() => {
		if (!availableVideos.length) {
			selectedVideoId = '';
			return;
		}

		const hasVideo = availableVideos.some((video) => video.id === selectedVideoId);
		if (!hasVideo) {
			selectedVideoId = availableVideos[0].id;
		}
	});

	function getModulesByGroup(group: OrionModule['group']) {
		return orionModules.filter((module) => module.group === group);
	}

	function startTranscription() {
		if (!selectedVideo || !selectedFolder) {
			return;
		}

		submissionStatus = 'sent';
		protocolCode = `ORION-${Date.now().toString().slice(-6)}`;
	}
</script>

<div class="relative min-h-dvh overflow-hidden bg-[#050505] text-white">
	<div class="orion-stars pointer-events-none absolute inset-0"></div>
	<div class="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-orange-700/15 blur-[120px]"></div>
	<div class="pointer-events-none absolute -bottom-24 right-0 h-[420px] w-[420px] rounded-full bg-orange-900/20 blur-[100px]"></div>

	<div class="relative z-10 mx-auto flex min-h-dvh w-full max-w-[1600px] flex-col md:flex-row">
		<aside
			class="grid-dark z-20 w-full border-b border-white/10 bg-[#0a0a0a]/90 p-6 backdrop-blur-xl md:sticky md:top-0 md:h-dvh md:w-80 md:border-b-0 md:border-r"
		>
			<div class="mb-8 flex items-center justify-between">
				<div>
					<p class="text-xs uppercase tracking-[0.22em] text-orange-300/85">Orion Platform</p>
					<h1 class="mt-1 text-2xl font-medium">System Console</h1>
				</div>
			</div>

			<div class="mb-6 rounded-2xl border border-orange-400/25 bg-orange-500/10 p-4 orange-glow">
				<p class="text-xs uppercase tracking-[0.16em] text-orange-300">Cobertura atual</p>
				<p class="mt-2 text-3xl font-medium">{healthyModulesCount}/{orionModules.length}</p>
				<p class="mt-1 text-sm text-neutral-300">modulos prontos no backend</p>
			</div>

			<div class="space-y-6 overflow-y-auto pb-8">
				{#each menuGroups as group}
					<section>
						<h2 class="mb-2 text-xs uppercase tracking-[0.2em] text-neutral-400">{group}</h2>
						<div class="space-y-2">
							{#each getModulesByGroup(group) as module}
								<button
									class={`w-full rounded-xl border px-3 py-3 text-left transition ${selectedModuleId === module.id ? 'border-orange-400/60 bg-orange-500/20' : 'border-white/10 bg-white/[0.03] hover:border-orange-500/40 hover:bg-orange-500/10'}`}
									onclick={() => (selectedModuleId = module.id)}
								>
									<div class="flex items-center justify-between">
										<span class="text-sm font-medium">{module.title}</span>
										<span
											class={`rounded-full px-2 py-0.5 text-[10px] uppercase ${module.status === 'ready'
												? 'bg-emerald-500/20 text-emerald-300'
												: 'bg-amber-500/20 text-amber-300'}`}
										>
											{module.status}
										</span>
									</div>
									<p class="mt-1 text-xs text-neutral-400">{module.description}</p>
								</button>
							{/each}
						</div>
					</section>
				{/each}
			</div>
		</aside>

		<main class="grid-dark flex-1 p-4 md:p-8">
			<header class="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4 backdrop-blur-lg">
				<div>
					<p class="text-xs uppercase tracking-[0.2em] text-orange-300">Orion Workspace</p>
					<h2 class="mt-1 text-2xl md:text-3xl">{selectedModule.title}</h2>
				</div>
				<div class="flex items-center gap-3">
					<button class="rounded-full border border-white/20 px-4 py-2 text-xs hover:bg-white/10">
						Ver endpoints
					</button>
					<button
						class="rounded-full border border-orange-300/50 bg-gradient-to-r from-orange-500 to-amber-500 px-4 py-2 text-xs font-semibold text-[#2b1205] transition hover:brightness-110"
					>
						{selectedModule.actionLabel}
					</button>
				</div>
			</header>

			<div class="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
				<section class="rounded-2xl border border-white/10 bg-black/25 p-5 backdrop-blur-xl">
					<div class="mb-5 flex items-center justify-between">
						<h3 class="text-xl">Pipeline de Transcricao</h3>
						<div class="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-300">
							Mock ativo
						</div>
					</div>

					<div class="grid gap-4 md:grid-cols-2">
						<label class="space-y-2 text-sm">
							<span class="text-neutral-300">Pasta do Google Drive</span>
							<select
								class="w-full rounded-xl border border-white/15 bg-[#111111] px-3 py-2 text-sm outline-none ring-orange-400/50 transition focus:ring-2"
								bind:value={selectedFolderId}
							>
								{#each mockedDriveFolders as folder}
									<option value={folder.id}>{folder.name}</option>
								{/each}
							</select>
						</label>

						<label class="space-y-2 text-sm">
							<span class="text-neutral-300">Arquivo de video</span>
							<select
								class="w-full rounded-xl border border-white/15 bg-[#111111] px-3 py-2 text-sm outline-none ring-orange-400/50 transition focus:ring-2 disabled:opacity-40"
								bind:value={selectedVideoId}
								disabled={!availableVideos.length}
							>
								{#if availableVideos.length}
									{#each availableVideos as video}
										<option value={video.id}>{video.name}</option>
									{/each}
								{:else}
									<option value="">Nenhum video encontrado</option>
								{/if}
							</select>
						</label>

						<fieldset class="space-y-2 text-sm md:col-span-2">
							<legend class="mb-2 text-neutral-300">Modo de execucao</legend>
							<div class="flex flex-wrap gap-2">
								<button
									class={`rounded-full border px-4 py-2 text-xs transition ${queueMode === 'durable' ? 'border-orange-400/60 bg-orange-500/20 text-orange-200' : 'border-white/20 hover:bg-white/10'}`}
									onclick={() => (queueMode = 'durable')}
								>
									Durable Function
								</button>
								<button
									class={`rounded-full border px-4 py-2 text-xs transition ${queueMode === 'direct' ? 'border-orange-400/60 bg-orange-500/20 text-orange-200' : 'border-white/20 hover:bg-white/10'}`}
									onclick={() => (queueMode = 'direct')}
								>
									Endpoint direto
								</button>
							</div>
						</fieldset>
					</div>

					{#if selectedVideo}
						<div class="mt-5 grid gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 md:grid-cols-4">
							<div>
								<p class="text-[10px] uppercase tracking-[0.16em] text-neutral-400">Nome</p>
								<p class="mt-1 text-sm">{selectedVideo.name}</p>
							</div>
							<div>
								<p class="text-[10px] uppercase tracking-[0.16em] text-neutral-400">Duracao</p>
								<p class="mt-1 text-sm">{selectedVideo.duration}</p>
							</div>
							<div>
								<p class="text-[10px] uppercase tracking-[0.16em] text-neutral-400">Tamanho</p>
								<p class="mt-1 text-sm">{selectedVideo.size}</p>
							</div>
							<div>
								<p class="text-[10px] uppercase tracking-[0.16em] text-neutral-400">Atualizado</p>
								<p class="mt-1 text-sm">{selectedVideo.updatedAt}</p>
							</div>
						</div>
					{/if}

					<div class="mt-5 flex flex-wrap items-center gap-3">
						<button
							class="rounded-full border border-orange-300/50 bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2.5 text-sm font-semibold text-[#2b1205] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-35"
							onclick={startTranscription}
							disabled={!selectedVideo}
						>
							Transcrever video
						</button>
						<button class="rounded-full border border-white/20 px-5 py-2.5 text-sm hover:bg-white/10">
							Salvar preset
						</button>
					</div>

					{#if submissionStatus === 'sent' && selectedFolder && selectedVideo}
						<p class="mt-4 rounded-xl border border-orange-400/25 bg-orange-500/10 p-3 text-sm text-orange-100">
							Job enviado com sucesso. Protocolo <strong>{protocolCode}</strong> para
							<strong>{selectedFolder.name}</strong> via modo
							<strong>{queueMode}</strong>.
						</p>
					{/if}
				</section>

				<section class="space-y-6">
					<div class="rounded-2xl border border-white/10 bg-black/25 p-5 backdrop-blur-xl">
						<h3 class="text-lg">Endpoints do modulo</h3>
						<div class="mt-4 space-y-2">
							{#each selectedModule.endpoints as endpoint}
								<div class="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 font-mono text-xs text-orange-200">
									{endpoint}
								</div>
							{/each}
						</div>
					</div>

					<div class="rounded-2xl border border-white/10 bg-black/25 p-5 backdrop-blur-xl">
						<h3 class="text-lg">Status operacional</h3>
						<div class="mt-4 space-y-3 text-sm">
							<div class="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-2">
								<span>Integracao Google Drive</span>
								<span class="text-emerald-300">Online</span>
							</div>
							<div class="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-2">
								<span>Azure Durable</span>
								<span class="text-emerald-300">Online</span>
							</div>
							<div class="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-2">
								<span>Queue Service Bus</span>
								<span class="text-amber-300">Fila media</span>
							</div>
						</div>
					</div>
				</section>
			</div>

			<section class="mt-6 rounded-2xl border border-white/10 bg-black/25 p-5 backdrop-blur-xl">
				<h3 class="text-lg">Todas as funcionalidades do Orion</h3>
				<p class="mt-1 text-sm text-neutral-400">
					Resumo direto do `requisitos-orion.md`, para navegacao rapida no sistema.
				</p>
				<div class="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
					{#each orionModules as module}
						<button
							class={`rounded-xl border px-3 py-3 text-left transition ${selectedModuleId === module.id ? 'border-orange-400/70 bg-orange-500/20' : 'border-white/10 bg-white/[0.03] hover:border-orange-500/40 hover:bg-orange-500/10'}`}
							onclick={() => (selectedModuleId = module.id)}
						>
							<p class="text-sm font-medium">{module.title}</p>
							<p class="mt-1 text-xs text-neutral-400">{module.group} • {module.status}</p>
						</button>
					{/each}
				</div>
			</section>
		</main>
	</div>
</div>
