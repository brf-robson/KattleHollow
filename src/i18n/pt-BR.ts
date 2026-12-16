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
    hibiscus: {
      name: 'Hibisco Carmim',
      short: 'Hibisco',
      note: 'Pétalas vermelho-escuras que gostam da sombra atrás da cabana.',
      where: 'atrás da cabana e perto das pedras do leste',
    },
    lemongrass: {
      name: 'Capim-limão do Prado',
      short: 'Capim-limão',
      note: 'Folhas altas com cheiro de limão balançando no prado do sul.',
      where: 'no prado do sul',
    },
    ginger: {
      name: 'Gengibre do Bosque',
      short: 'Gengibre',
      note: 'Raízes picantes sob folhas largas, só no bosque antigo.',
      where: 'no bosque do outro lado do riacho',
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
    crimson_hibiscus: {
      name: 'Brilho de Hibisco Carmim',
      description: 'Hibisco azedinho cor de rubi, suavizado com rosa-mosqueta.',
    },
    meadow_lemongrass: {
      name: 'Brisa de Capim-limão',
      description: 'Capim-limão vivo sobre uma base macia de camomila.',
    },
    grove_ginger: {
      name: 'Gengibre do Bosque Antigo',
      description: 'Gengibre que aquece, acalmado por um raminho de lavanda.',
    },
    moonlit_bloom: {
      name: 'Flor ao Luar',
      description: 'Receita secreta de três flores que brilha como a lua.',
    },
    forest_spice: {
      name: 'Especiaria da Mata',
      description: 'Receita secreta: o calor do gengibre, o frescor da hortelã e uma faísca de rosa-mosqueta.',
    },
  },

  secretHints: {
    moonlit_bloom: 'Dizem por aí: "três flores de três cores: violeta, carmim e uma folha do prado."',
    forest_spice: 'Dizem por aí: "algo do bosque, algo do riacho e algo das pedras."',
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
    porcelain_teapot: {
      name: 'Bule de Porcelana',
      description: 'Um bule pintado e duas xícaras num suportinho de madeira.',
    },
    drying_rack: {
      name: 'Varal de Ervas',
      description: 'Maços de ervas pendurados de cabeça para baixo num varal de galhos.',
    },
    quilted_armchair: {
      name: 'Poltrona de Retalhos',
      description: 'Uma poltrona funda de retalhos, feita para tardes longas.',
    },
    moon_lamp: {
      name: 'Luminária de Lua',
      description: 'Uma esfera clarinha que brilha num suporte de galho torcido.',
    },
    firefly_jar: {
      name: 'Pote de Vagalumes',
      description: 'Um pote de vidro com vagalumes amigos que nunca param de brilhar.',
    },
    wind_chime: {
      name: 'Sino de Vento da Raposa',
      description: 'Tubos ocos que cantam com a brisa. Presente da Fenna.',
    },
    apple_basket: {
      name: 'Cesto de Maçãs',
      description: 'Um cesto trançado cheio de maçãs. Presente do Espinho.',
    },
    book_stack: {
      name: 'Pilha de Livros Antigos',
      description: 'Livros muito lidos com uma vela em cima. Presente do Uhu.',
    },
    flower_wreath: {
      name: 'Guirlanda de Flores',
      description: 'Um aro de flores do prado num suporte. Presente da Trevo.',
    },
    potted_fern: {
      name: 'Samambaia no Vaso',
      description: 'Uma samambaia viçosa transbordando de um vaso esmaltado.',
    },
    stone_lantern: {
      name: 'Lanterna de Pedra',
      description: 'Uma lanterna de pedras empilhadas com uma luz morna dentro.',
    },
    rocking_chair: {
      name: 'Cadeira de Balanço',
      description: 'Uma cadeira de balanço de ripas que range só um pouquinho.',
    },
  },

  slots: {
    porch_left: 'Canto oeste do alpendre',
    porch_center: 'Tapete da lareira do alpendre',
    porch_right: 'Canto leste do alpendre',
    yard_garden: 'Pedestal do jardim do prado',
    yard_creek: 'Mirante à beira do riacho',
    yard_hearth: 'Clareira da fogueira',
    yard_well: 'Canto do poço dos desejos',
    yard_meadow: 'Lugar no prado do sul',
    cabin_hearth: 'Lareira da cabana',
    cabin_window: 'Canto da janela da cabana',
    cabin_nook: 'Cantinho de leitura da cabana',
    cabin_rug: 'Tapete da cabana',
    grove_shrine: 'Círculo de pedras do bosque',
    grove_pond: 'Beira do lago do bosque',
  },

  visitors: {
    fox: { name: 'Fenna, a Raposa', hello: 'Fenna balança o rabo e fareja o ar.' },
    hedgehog: { name: 'Espinho, o Ouriço', hello: 'Espinho chega devagar, com folhas presas nos espinhos.' },
    owl: { name: 'Uhu, a Coruja', hello: 'Uhu pisca devagar e afofa as penas.' },
    rabbit: { name: 'Trevo, a Coelha', hello: 'Trevo dá pulinhos no lugar, mexendo as orelhas.' },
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
      description: 'Prepare 3 chás de ervas diferentes.',
    },
    cozy_sanctuary: {
      title: 'Refúgio Vivo',
      description: 'Decore 5 lugares do alpendre e do quintal com artefatos.',
    },
    first_guest: {
      title: 'Primeira Visita',
      description: 'Sirva uma xícara de chá para um visitante perto do caminho.',
    },
    grove_forager: {
      title: 'Rumo ao Bosque',
      description: 'Colha 3 Gengibres do Bosque do outro lado do riacho.',
    },
    secret_blend: {
      title: 'Receita Secreta',
      description: 'Descubra um chá secreto no modo Experimentar da chaleira.',
    },
    good_neighbor: {
      title: 'Boa Vizinhança',
      description: 'Sirva 5 xícaras de chá para visitantes.',
    },
    tea_collector: {
      title: 'Colecionador de Chás',
      description: 'Prepare 7 chás diferentes.',
    },
    hollow_in_bloom: {
      title: 'Vale em Flor',
      description: 'Decore 10 lugares em volta da cabana, dentro dela e no bosque.',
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
    touchControls: {
      stick: 'Controle à esquerda',
      drag: 'Arrastar',
      pinch: 'Pinça',
      zoom: 'Zoom',
      hand: 'Botão da mão',
    },
    saveSummary: (teas: number, teaTotal: number, spots: number, spotTotal: number, coins: number) =>
      `${teas}/${teaTotal} chás · ${spots}/${spotTotal} lugares decorados · ${coins} moedas`,
    languageLabel: 'Idioma',
  },

  hud: {
    teas: (done: number, total: number) => `Chás ${done}/${total}`,
    artifacts: (done: number, total: number) => `Artefatos ${done}/${total}`,
    visitors: (done: number, total: number) => `Visitas ${done}/${total}`,
    goal: 'Meta',
    journal: 'Diário de tarefas (J)',
    store: 'Loja da mata (B)',
    mute: 'Silenciar áudio (M)',
    unmute: 'Ativar áudio (M)',
    settings: 'Configurações gráficas e guia',
    pause: 'Pausar jogo (Esc)',
    fullscreen: 'Tela cheia',
    exitFullscreen: 'Sair da tela cheia',
    relaxingFire: 'Relaxando na fogueira · Esc ou clique para levantar',
    restingWindow: 'Descansando no banco da janela · Esc ou clique para levantar',
    relaxingFireTouch: 'Relaxando na fogueira · Toque para levantar',
    restingWindowTouch: 'Descansando no banco da janela · Toque para levantar',
  },

  touch: {
    hop: 'Pular',
  },

  prompts: {
    store: 'Barraca do Mercado',
    kettle: 'Chaleira de Cobre',
    campfire: 'Fogueira',
    window: 'Banco Ensolarado da Janela',
    cabinDoor: 'Porta da Cabana',
    brambles: 'Espinheiro Fechado',
    actions: {
      gather: 'Colher erva',
      open_store: 'Abrir loja',
      brew: 'Preparar chá',
      place: 'Colocar artefato',
      swap: 'Trocar artefato',
      relax_fire: 'Relaxar na fogueira',
      rest_window: 'Descansar na janela',
      stand_up: 'Levantar',
      enter_cabin: 'Entrar',
      leave_cabin: 'Sair',
      greet_visitor: 'Conversar',
      inspect: 'Olhar',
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
    stepsTouch: {
      gather: 'Use o controle à esquerda para chegar perto de uma erva brilhando e toque no botão da mão para colher.',
      brew: 'Colha algumas ervas e toque no botão da mão na chaleira de cobre do alpendre para preparar um chá.',
      journal: 'Toque no livro lá em cima para abrir o diário e resgatar moedas pelas tarefas concluídas.',
      place: 'Vá até um pedestal de pedra ou o alpendre e toque no botão da mão para colocar um artefato.',
      store: 'Visite a barraca do mercado (ou toque na sacola lá em cima) para vender ervas e comprar decorações.',
    },
  },

  kettle: {
    title: 'Chaleira de Cobre',
    subtitle: 'Use as ervas colhidas para preparar chás e desbloquear artefatos aconchegantes.',
    brewed: 'Preparado',
    unlocks: (artifact: string) => `Desbloqueia ${artifact}`,
    brew: 'Preparar',
    findHerb: (herb: string, where: string) => `Procure ${herb} ${where}.`,
    recipesTab: 'Receitas',
    experimentTab: 'Experimentar',
    secretUnknown: 'Receita secreta ???',
    secretFound: 'Secreta',
    experimentHint: 'Escolha 3 ervas do cesto e coloque juntas na chaleira. Se não virar nada, as ervas voltam para você.',
    potLabel: 'Na chaleira',
    emptyPot: 'Vazia',
    addHerb: (herb: string, have: number) => `Colocar ${herb} (restam ${have})`,
    removeHerb: (herb: string) => `Tirar ${herb}`,
    clearPot: 'Esvaziar a chaleira',
    steepMix: 'Preparar a mistura',
    noMatch: 'As ervas só ficaram boiando. Não virou chá, e elas voltaram para o cesto.',
    closeMatch: 'Hum, quase lembrou alguma coisa! Tente trocar uma erva.',
    secretsFound: (found: number, total: number) => `Receitas secretas encontradas: ${found}/${total}`,
  },

  visitor: {
    dialogLabel: (name: string) => `Visita de ${name}`,
    asks: (tea: string) => `Você me faria uma xícara de ${tea}, por favor?`,
    reward: (coins: number) => `Paga ${coins} moedas`,
    giftProgress: (cups: number, total: number) => `Xícaras servidas: ${cups}/${total} · um presente depois de ${total}`,
    giftGiven: 'Já deixou um presente para você. Mas ainda adora um chá!',
    serve: 'Preparar e servir',
    notNow: 'Agora não',
  },

  placement: {
    dialogLabel: (spot: string) => `Decorar ${spot}`,
    subtitle: 'Coloque ou troque artefatos e escolha uma cor para cada um.',
    placedHere: 'Está aqui',
    availableInStore: (price: number) => `À venda na loja (${price} moedas)`,
    unlockByBrewing: 'Prepare um chá na chaleira de cobre para desbloquear.',
    unlockBySecret: 'Descubra uma receita secreta para desbloquear.',
    unlockByVisitor: (name: string) => `Presente de ${name} depois de algumas xícaras de chá.`,
    colour: 'Cor',
    colourOption: (n: number) => `Cor ${n}`,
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
    subtitle: 'Conclua tarefas para ganhar Moedas de Bolota.',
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
    touchControls: 'Controles de toque',
    touchControlsHint: 'Controle e botões na tela. No automático, aparecem quando você joga com os dedos.',
    touchOptions: { auto: 'Automático', on: 'Ligado', off: 'Desligado' },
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
    cabin: {
      title: 'Um Refúgio Aconchegante ao Entardecer',
      body: 'Sua cabana brilha com chás e tesouros. Escute: o espinheiro perto do riacho se abriu. Atravesse as pedras do riacho para encontrar o bosque antigo.',
    },
    bloom: {
      title: 'Vale em Flor',
      body: 'Cada canto do vale ganhou vida e carinho, e os vizinhos já sabem o caminho da sua chaleira. Obrigado por jogar!',
    },
    teasBrewed: 'Chás preparados',
    artifactsPlaced: 'Lugares decorados',
    visitorsServed: 'Visitas atendidas',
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
    fullscreenUnavailable:
      'Este navegador não permite tela cheia. No iPhone, toque em Compartilhar, depois em Adicionar à Tela de Início, e abra o jogo por lá.',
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
    discovered: (tea: string, artifact: string) => `Receita secreta descoberta: ${tea}! · Desbloqueou ${artifact}`,
    noMatch: 'Não virou chá. As ervas voltaram para o cesto.',
    visitorArrived: (name: string) => `${name} está esperando perto do caminho`,
    served: (name: string, coins: number) => `${name} toma o chá todo feliz (+${coins} moedas)`,
    visitorGift: (name: string, artifact: string) => `${name} deixou um presente: ${artifact}`,
    brambles: 'O espinheiro está fechado demais. Termine a cabana primeiro (3 chás, 5 lugares).',
  },
};
