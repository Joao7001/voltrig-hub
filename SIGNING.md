# Assinatura Digital do `.exe` (Remover aviso do Windows SmartScreen)

O **VoltRig** já assina atualizações internamente via chave criptográfica Tauri (`TAURI_SIGNING_PRIVATE_KEY`).
Para remover também o aviso vermelho do **Microsoft Defender SmartScreen** na instalação inicial, basta conectar o repositório ao **[SignPath.io](https://signpath.io/)** (gratuito para projetos open-source):

1. Crie uma conta gratuita no **SignPath.io** (plano *Open Source*) e conecte o repositório `Joao7001/voltrig-hub`.
2. Crie um Projeto (`voltrig-hub`) e uma Política de Assinatura (*Release Signing*).
3. Nos **Secrets** do seu repositório no GitHub (`Settings -> Secrets and variables -> Actions`), adicione:
   - `SIGNPATH_API_TOKEN`
   - `SIGNPATH_ORGANIZATION_ID`
   - `SIGNPATH_PROJECT_SLUG` (ex: `voltrig-hub`)
   - `SIGNPATH_SIGNING_POLICY_SLUG` (ex: `release-signing`)

O workflow `.github/workflows/build-windows.yml` já detecta automaticamente esses secrets quando presentes e assina o `.exe` e `.msi` antes de publicar a Release.
