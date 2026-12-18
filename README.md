<p align="center">
  <img src="src/assets/voltrig-logo.jpg" alt="VoltRig Logo" width="460" />
</p>

# VoltRig — Gaming Optimizer Hub

**VoltRig** é um hub gratuito, leve e **100% local** criado para otimizar computadores para jogos — reunindo limpeza segura de arquivos, desinstalador com separação de jogos e aplicativos, verificação oficial de drivers, liberação de memória RAM e monitoramento de temperaturas em tempo real.

---

## Download Direto (Windows 10 / 11)

- **[Baixar Instalador Direto — VoltRig Setup (.exe)](https://github.com/Joao7001/voltrig-hub/releases/latest/download/VoltRig_0.1.6_x64-setup.exe)**
- **[Ver Todas as Versões / Releases (.exe e .msi)](https://github.com/Joao7001/voltrig-hub/releases/latest)**

> **Atualização Automática Integrada:** O VoltRig verifica novas versões automaticamente ao abrir (via GitHub Releases assinado digitalmente) e permite atualizar com 1 clique sem precisar baixar manualmente de novo.

---

## O que o VoltRig faz

1. **Central Gamer (Dashboard)**
   - Pontuação de saúde do computador, atalho **Modo Jogo (Liberar RAM)** e leitura ao vivo de CPU, RAM, GPU e temperatura máxima.
2. **Limpeza & Espaço em Disco**
   - Remove apenas caches e temporários seguros (Windows Temp, navegadores, Windows Update, minidumps).
   - Inclui buscador de **Arquivos Pesados** para você escolher manualmente o que apagar.
3. **Biblioteca de Jogos & Apps (Desinstalador)**
   - Separa automaticamente **Jogos** (Steam, Epic Games, Riot), **Aplicativos** e **Runtimes/Sistema** para desinstalação rápida.
4. **Drivers & Atualizações Oficiais (100% Grátis)**
   - Lista seus drivers instalados e aciona o **Windows Update / Winget** oficial, além de links diretos para NVIDIA, AMD, Intel e Realtek.
5. **Boost de Memória RAM**
   - Libera memória RAM em segundo plano e lista os processos mais pesados com trava de segurança contra processos críticos do sistema.
6. **Sensores, Temperaturas & GPU**
   - Monitora uso da CPU por núcleo, GPU/VRAM, sensores térmicos e espaço em disco em tempo real.

---

## Segurança e Privacidade (Zero Risco)

- **100% Offline:** nenhuma telemetria é enviada para servidores externos e nenhuma porta de rede é aberta.
- **Travas de Proteção:** diretórios críticos do sistema (`System32`, `Program Files`, `/usr`, `/etc`) e processos essenciais do sistema operacional são bloqueados no código contra exclusão ou encerramento.

---

## Desenvolvimento Local

```bash
npm install
npm run tauri dev     # Executar em modo desenvolvimento
npm run tauri build   # Gerar instalador (.exe / .msi / .AppImage)
```
