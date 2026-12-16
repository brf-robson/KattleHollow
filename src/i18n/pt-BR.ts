import type { Dictionary } from './en';

/** Português do Brasil. Mesmas chaves de en.ts. */
export const ptBR: Dictionary = {
  languageName: 'Português (Brasil)',

  common: {
    close: 'Fechar',
    cancel: 'Cancelar',
    coins: 'Moedas de Bolota',
    owned: 'Adquirido',
    buyFor: (price: number) => `Comprar · ${price}`,
  },

  herbs: {
    chamomile: {
      name: 'Camomila do Sol',
      short: 'Camomila',
      note: 'Flores mornas com aroma de maçã, do prado ensolarado.',
      where: 'no prado ensolarado',
    },
    mint: {
      name: 'Hortelã do Riacho',
      short: 'Hortelã',
      note: 'Folhas frescas e crocantes que crescem à beira do riacho raso.',
      where: 'à beira do riacho, perto da ponte',
    },
    lavender: {
      name: 'Lavanda do Crepúsculo',
      short: 'Lavanda',
      note: 'Ramos violeta e perfumados perto dos pinheiros cobertos de musgo.',
      where: 'perto dos pinheiros com musgo',
    },
    rosehip: {
      name: 'Rosa-mosqueta de Outono',
      short: 'Rosa-mosqueta',
      note: 'Frutinhas cor de brasa escondidas entre pedras aquecidas pelo sol.',
      where: 'ao lado das pedras aquecidas pelo sol',
    },
  },

  teas: {
    golden_chamomile: {
      name: 'Camomila Dourada da Lareira',
      description: 'Camomila ensolarada com um toque morno de rosa-mosqueta.',
    },
    woodland_mint: {
      name: 'Hortelã do Riacho da Mata',
      description: 'Hortelã fresca do riacho equilibrada com pétalas suaves de camomila.',
    },
    twilight_lavender: {
      name: 'Lavanda dos Pinheiros ao Anoitecer',
      description: 'Flores calmantes de lavanda em infusão com rosa-mosqueta silvestre.',
    },
  },

  artifacts: {
    birch_stool: {
      name: 'Banquinho de Bétula Entalhado',
      description: 'Um banquinho baixo e firme, lixado à mão.',
    },
    amber_lantern: {
      name: 'Lanterna de Papel Âmbar',
      description: 'Lanterna de papel de arroz com um brilho cor de mel ao entardecer.',
    },
    clay_planter: {
      name: 'Vaso de Ervas de Terracota',
      description: 'Um vaso de barro esmaltado cheio de flores perfumadas.',
    },
    tea_cushion: {
      name: 'Almofada Trançada e Bandeja de Chá',
      description: 'Almofada acolchoada ao lado de uma pequena bandeja de cedro.',
    },
    stone_birdbath: {
      name: 'Bebedouro de Pedra com Musgo',
      description: 'Bacia de pedra entalhada com água do riacho e um passarinho esculpido.',
    },
    mushroom_totem: {
      name: 'Tronco de Cogumelos Pintados',
      description: 'Um punhado divertido de cogumelos vermelhos sobre casca de cedro.',
    },
    windmill_pinwheel: {
      name: 'Cata-vento de Jardim',
      description: 'Cata-vento de madeira pintada que gira devagar com a brisa.',
    },
    copper_sundial: {
      name: 'Relógio de Sol de Cobre',
      description: 'Mostrador polido sobre uma coluna canelada de jardim.',
    },
    honeybee_hive: {
      name: 'Colmeia de Palha Trançada',
      description: 'Colmeia de palha sobre um suporte de madeira, perto do trevo do prado.',
    },
  },

  slots: {
    porch_left: 'Canto oeste do alpendre',
    porch_center: 'Tapete da lareira do alpendre',
    porch_right: 'Canto leste do alpendre',
    yard_garden: 'Pedestal do jardim do prado',
    yard_creek: 'Mirante à beira do riacho',
    yard_hearth: 'Clareira da fogueira',
  },

  tasks: {
    morning_harvest: {
      title: 'Colheita da Manhã',
      description: 'Colha 3 ervas silvestres em qualquer lugar da clareira.',
    },
    creek_forager: {
      title: 'Coleta no Riacho',
      description: 'Colha 2 Hortelãs do Riacho perto da ponte de madeira.',
    },
    first_steep: {
      title: 'Apito da Chaleira',
      description: 'Prepare seu primeiro chá de ervas na chaleira do alpendre.',
    },
    porch_maker: {
      title: 'Toque de Lar',
      description: 'Coloque 2 artefatos nos pedestais do alpendre ou do quintal.',
    },
    master_brewer: {
      title: 'Sommelier de Chá',
      description: 'Prepare as 3 receitas especiais de chá.',
    },
    cozy_sanctuary: {
      title: 'Refúgio Vivo',
      description: 'Decore 5 lugares do alpendre e do quintal com artefatos.',
    },
    comm_herb_bundle: {
      title: 'Encomenda do Mercador',
      description: 'Entregue 2 ervas da sua bolsa na barraca do mercado.',
    },
    comm_campfire_rest: {
      title: 'Pausa na Fogueira',
      description: 'Descanse ao lado da fogueira ou no banco ensolarado da janela.',
    },
  },

  title: {
    subtitle: 'CABANA NA MATA · CHÁS DE ERVAS',
    tagline:
      'Colha ervas silvestres pela clareira ensolarada, prepare chás reconfortantes, negocie na barraca do mercado e decore os arredores da sua cabana.',
    enter: 'Entrar na Clareira',
    continue: 'Continuar',
    newGame: 'Novo Jogo',
    settings: 'Configurações',
    controls: {
      move: 'Andar',
      look: 'Olhar',
      hop: 'Pular',
      interact: 'Interagir',
      store: 'Loja',
      journal: 'Diário',
      pause: 'Pausar',
    },
    controlsLabel: 'Controles',
    drag: 'Arrastar',
    space: 'Espaço',
    saveSummary: (teas: number, spots: number, coins: number) =>
      `${teas}/3 chás · ${spots}/6 lugares decorados · ${coins} moedas`,
    languageLabel: 'Idioma',
  },

  hud: {
    teas: (done: number, total: number) => `Chás ${done}/${total}`,
    artifacts: (done: number, total: number) => `Artefatos ${done}/${total}`,
    journal: 'Diário de tarefas (J)',
    store: 'Loja da mata (B)',
    mute: 'Silenciar áudio (M)',
    unmute: 'Ativar áudio (M)',
    settings: 'Configurações gráficas e guia',
    pause: 'Pausar jogo (Esc)',
    relaxingFire: 'Relaxando na fogueira · Esc ou clique para levantar',
    restingWindow: 'Descansando no banco da janela · Esc ou clique para levantar',
  },

  prompts: {
    store: 'Barraca do Mercado',
    kettle: 'Chaleira de Cobre',
    campfire: 'Fogueira',
    window: 'Banco Ensolarado da Janela',
    actions: {
      gather: 'Colher erva',
      open_store: 'Abrir loja',
      brew: 'Preparar chá',
      place: 'Colocar artefato',
      swap: 'Trocar artefato',
      relax_fire: 'Relaxar na fogueira',
      rest_window: 'Descansar na janela',
      stand_up: 'Levantar',
    },
  },

  tutorial: {
    label: 'Dica',
    hide: 'Ocultar dicas',
    steps: {
      gather: 'Chegue perto de uma erva brilhando e aperte E para colher.',
      brew: 'Colha algumas ervas e aperte E na chaleira de cobre do alpendre para preparar um chá.',
      journal: 'Aperte J para abrir o diário e resgatar moedas pelas tarefas concluídas.',
      place: 'Vá até um pedestal de pedra ou o alpendre e aperte E para colocar um artefato.',
      store: 'Visite a barraca do mercado (ou aperte B) para vender ervas e comprar decorações.',
    },
  },

  kettle: {
    title: 'Chaleira de Cobre',
    subtitle: 'Use as ervas colhidas para preparar chás e desbloquear artefatos aconchegantes.',
    brewed: 'Preparado',
    unlocks: (artifact: string) => `Desbloqueia ${artifact}`,
    brew: 'Preparar',
    findHerb: (herb: string, where: string) => `Procure ${herb} ${where}.`,
  },

  placement: {
    dialogLabel: (spot: string) => `Decorar ${spot}`,
    subtitle: 'Coloque ou troque artefatos no alpendre e nos pedestais da clareira.',
    placedHere: 'Está aqui',
    availableInStore: (price: number) => `À venda na loja (${price} moedas)`,
    unlockByBrewing: 'Prepare um chá na chaleira de cobre para desbloquear.',
    remove: 'Remover',
    locked: 'Bloqueado',
    moveHere: 'Mover para cá',
    replace: 'Trocar',
    place: 'Colocar',
  },

  store: {
    dialogLabel: 'Loja do Mercado da Mata',
    title: 'Mercado da Mata',
    subtitle: 'Troque ervas por Moedas de Bolota e compre novos artefatos.',
    buyTab: 'Comprar artefatos',
    sellTab: 'Vender ervas',
    sellOne: (price: number) => `Vender 1 · +${price}`,
  },

  journal: {
    title: 'Diário de Tarefas',
    subtitle: 'Conclua tarefas e encomendas para ganhar Moedas de Bolota.',
    repeatable: 'Repetível',
    claimed: 'Resgatado',
    claim: (reward: number) => `Resgatar +${reward}`,
  },

  settings: {
    pauseTitle: 'Pausa na Cabana',
    pauseLabel: 'Pausa e configurações',
    title: 'Configurações',
    subtitle: 'Ajuste visual, áudio e câmera, ou consulte o guia de ervas.',
    optionsTab: 'Opções',
    guideTab: 'Guia de Campo',
    audioTab: 'Áudio e câmera',
    masterVolume: 'Volume geral',
    ambienceVolume: 'Ambiente',
    ambienceHint: 'Brisa e sons da mata.',
    effectsVolume: 'Efeitos',
    effectsHint: 'Passos, sininhos, chaleira e moedas.',
    cameraSensitivity: 'Velocidade da câmera',
    cameraSensitivityHint: 'Quão rápido a câmera gira quando você arrasta.',
    invertX: 'Inverter horizontal',
    invertY: 'Inverter vertical',
    invertHint: 'Troca o sentido da câmera ao arrastar.',
    tips: 'Dicas para iniciantes',
    tipsHint: 'Dicas curtas no topo da tela enquanto você aprende a jogar.',
    showFps: 'Mostrar FPS',
    showFpsHint: 'Um contador pequeno com quadros por segundo e chamadas de desenho, para conferir o desempenho.',
    on: 'Ligado',
    off: 'Desligado',
    language: 'Idioma',
    languageHint: 'Textos dos menus, do diário e da loja.',
    preset: 'Qualidade',
    presets: { auto: 'Auto', low: 'Baixa', medium: 'Equilibrada', high: 'Alta' },
    autoHint: (tier: string) => `Ajusta sozinho para manter o jogo fluido. Agora: ${tier}.`,
    shadows: 'Sombras',
    shadowsHint: 'Sombras suaves do sol sobre a clareira e o alpendre.',
    shadowOptions: { off: 'Desl.', low: 'Baixa', medium: 'Média', high: 'Alta' },
    viewDistance: 'Distância de visão',
    viewDistanceHint: 'Controla a névoa da mata e a visibilidade dos pinheiros distantes.',
    distanceOptions: { near: 'Perto', medium: 'Média', far: 'Longe' },
    resolution: 'Escala de resolução',
    resolutionHint: 'Ajusta a nitidez da imagem para a sua tela.',
    glow: 'Brilho morno',
    glowHint: 'Adiciona um brilho dourado de fim de tarde às lanternas, janelas e brasas.',
    enabled: 'Ligado',
    disabled: 'Desligado',
    guideHerbs: 'Ervas Silvestres da Clareira',
    guideTeas: 'Chás do Alpendre',
    titleScreen: 'Tela inicial',
    restart: 'Reiniciar',
    resume: 'Continuar',
    done: 'Pronto',
  },

  milestone: {
    title: 'Um Refúgio Aconchegante ao Entardecer',
    body: 'Você preparou todos os chás da mata e enfeitou os arredores da cabana com artefatos escolhidos a dedo. Continue passeando perto da fogueira ou comece uma nova tarde.',
    teasBrewed: 'Chás preparados',
    artifactsPlaced: 'Artefatos colocados',
    keepWandering: 'Continuar passeando',
    newAfternoon: 'Nova tarde',
  },

  confirmNewGame: {
    title: 'Começar um novo jogo?',
    message:
      'Suas ervas, chás, moedas e decorações da cabana serão apagados. Não dá para desfazer.',
    confirm: 'Apagar e recomeçar',
  },

  toasts: {
    gathered: (herb: string) => `Você colheu ${herb}`,
    brewedUnlocked: (tea: string, artifact: string) => `Você preparou ${tea} · Desbloqueou ${artifact}`,
    brewedAgain: (tea: string) => `Mais uma xícara de ${tea}`,
    placed: (artifact: string, spot: string) => `Você colocou ${artifact} em ${spot}`,
    cleared: (spot: string) => `Você esvaziou: ${spot}`,
    purchased: (artifact: string) => `Você comprou ${artifact}`,
    sold: (herb: string, coins: number) => `Você vendeu ${herb} por +${coins} moedas`,
    taskDone: (task: string, coins: number) => `Tarefa concluída: ${task} (+${coins} moedas)`,
    relaxFire: 'Se aquecendo ao lado da fogueira crepitante',
    restWindow: 'Vendo o pôr do sol do banco da janela',
  },
};
