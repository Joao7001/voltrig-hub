<p align="center">
  <img src="src/assets/voltrig-logo.jpg" alt="VoltRig — Gaming Optimizer Hub" width="460" />
</p>

<h1 align="center">VoltRig — Gaming Optimizer Hub</h1>

<p align="center">
  <strong>Hub gamer gratuito, leve e 100% local para otimizar seu PC, liberar RAM, monitorar temperaturas, limpar arquivos inúteis, gerenciar jogos e verificar drivers oficiais.</strong>
</p>

<p align="center">
  <a href="https://github.com/Joao7001/voltrig-hub/releases/latest">
    <img src="https://img.shields.io/badge/Windows-10%20%2F%2011-0078D6?style=flat-square&logo=windows&logoColor=white" alt="Windows 10/11" />
  </a>&nbsp;
  <img src="https://img.shields.io/badge/100%25%20Local-Zero%20Telemetria-B6F500?style=flat-square&labelColor=0A0C0F" alt="100% Local" />&nbsp;
  <img src="https://img.shields.io/badge/Auto--Update-Integrado-10B981?style=flat-square&labelColor=0A0C0F" alt="Auto-Update Integrado" />&nbsp;
  <img src="https://img.shields.io/badge/Tauri%20v2-Rust%20%2B%20React-F59E0B?style=flat-square&labelColor=0A0C0F" alt="Tauri v2 + Rust + React" />
</p>

---

## Download Direto (Windows 10 / 11)

- **[Baixar Instalador Direto — VoltRig Setup (.exe)](https://github.com/Joao7001/voltrig-hub/releases/latest/download/VoltRig_0.2.7_x64-setup.exe)**
- **[Ver Todas as Versões / Releases (.exe e .msi)](https://github.com/Joao7001/voltrig-hub/releases/latest)**

> **Atualização Automática Integrada:** O VoltRig verifica novas versões automaticamente ao abrir (via GitHub Releases assinado digitalmente) e permite atualizar com **1 clique** sem precisar baixar manualmente de novo.

---

## Telas do Aplicativo

### Visão Geral (Home Gamer & Boost & Jogar)
![Visão Geral — VoltRig](docs/screenshots/home.png)

### Limpeza & Espaço em Disco
![Limpeza & Espaço — VoltRig](docs/screenshots/cleaner.png)

### Desinstalar Apps & Jogos
![Desinstalar Apps & Jogos — VoltRig](docs/screenshots/apps.png)

### Memória RAM & Processos
![Memória RAM — VoltRig](docs/screenshots/memory.png)

### Sensores, Temperaturas & GPU
![Sensores & GPU — VoltRig](docs/screenshots/sensors.png)

---

## Funcionalidades Completas

### 1. Visão Geral (Home Gamer & Boost & Jogar)
- **Detecção automática da sua biblioteca de jogos** (Steam, Epic Games, Riot Games) com capas reais e tamanho em disco.
- **Boost & Jogar em 1 clique:** otimiza a memória RAM e limpa arquivos temporários seguros antes de iniciar o jogo escolhido.
- **Configuração de Boost por Jogo:** clique no ícone de engrenagem ao lado de **BOOST & JOGAR** para escolher individualmente se deseja ativar ou desativar o Boost naquele jogo, além de marcar quais ações rodar (*Liberar RAM* e *Limpar Temporários*).
- **Ping de Internet ao vivo:** medição contínua da latência da sua conexão em tempo real na barra superior e na Home.
- **Telemetria ao vivo:** leitura instantânea de CPU (%), GPU (°C e %), RAM (% e GB), Ping e acesso rápido à limpeza e drivers.

### 2. Limpeza & Espaço em Disco
- **Limpeza Segura de Temporários:** identifica e remove apenas caches e arquivos descartáveis (*Windows Temp*, *Cache de Navegadores*, *Cache do Windows Update*, *Minidumps* e *Logs*).
- **Buscador de Arquivos Pesados:** encontra os maiores arquivos do computador para você revisar manualmente e decidir o que apagar.

### 3. Desinstalar Apps & Jogos
- **Separação inteligente por abas:** organiza tudo em **Jogos**, **Aplicativos** e **Runtimes / Sistema**, exibindo os ícones reais dos programas.
- **Desinstalação rápida:** aciona o desinstalador oficial de cada programa diretamente pelo hub, sem scripts invasivos.

### 4. Drivers & Atualizações Oficiais (100% Grátis)
- **Verificação silenciosa de drivers desatualizados:** consulta exclusivamente o **Windows Update** para drivers — **nunca** mexe nem força atualização nos seus aplicativos instalados.
- **Visão limpa e organizada:** filtra por padrão os drivers **Principais** (*Placa de Vídeo*, *Áudio*, *Rede / Wi-Fi* e *Armazenamento*), evitando ruído de barramento da placa-mãe, com abas por categoria e barra de busca.
- **Links oficiais dos fabricantes:** acesso rápido às páginas oficiais da **NVIDIA GeForce**, **AMD Radeon / Ryzen**, **Intel Driver Support** e **Realtek**.

### 5. Memória RAM (Boost & Processos)
- **Liberação de Memória RAM:** libera memória em segundo plano de forma segura para reduzir engasgos em jogos.
- **Monitor de Processos em Tempo Real:** lista os processos que mais consomem RAM e CPU, permitindo encerrar apenas apps seguros (com proteção contra processos críticos do Windows).

### 6. Sensores, Temperaturas & GPU
- **Monitoramento térmico real:** leitura de temperatura de **CPU** e **GPU** (com suporte a sensores WMI/LibreHardwareMonitor e NVIDIA/AMD), uso por núcleo da CPU, memória VRAM da GPU e histórico dos últimos **60 segundos**.
- **Saúde dos Discos:** visualização clara de espaço usado e livre em cada unidade.

---

## Segurança e Privacidade (Zero Risco)

- **100% Local e Offline:** nenhuma informação do seu PC é enviada para servidores externos e nenhuma porta de rede é aberta.
- **Travas de Proteção no Código:** diretórios críticos do sistema (`Windows`, `System32`, `Program Files`, `/usr`, `/etc`) e processos essenciais do sistema operacional são bloqueados contra exclusão ou encerramento acidental.
- **Zero janelas piscando:** todos os comandos nativos no Windows rodam silenciosamente em segundo plano (`CREATE_NO_WINDOW`), sem abrir telas de CMD aleatórias.

---

## Tecnologias Utilizadas

| Camada | Stack |
| :--- | :--- |
| **Desktop Shell & Backend** | [Tauri v2](https://v2.tauri.app/) + **Rust** (`sysinfo`, Win32 APIs, PowerShell silencioso) |
| **Frontend & UI** | **React 19** + **TypeScript** + **Tailwind CSS v4** + **Lucide Icons** |
| **Auto-Updater & CI/CD** | **Tauri Updater Plugin** + **GitHub Actions** (`windows-latest`) |

---

## Desenvolvimento Local

```bash
# Instalar dependências do frontend
npm install

# Executar o app em modo desenvolvimento
npm run tauri dev

# Compilar build de produção (.exe / .msi / .AppImage)
npm run tauri build
```
