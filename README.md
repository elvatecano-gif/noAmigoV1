# noAmigo — Plataforma de Comércio Electrónico

**Slogan:** Tudo o que procuras, num só lugar.  
**Mercado inicial:** Moçambique (Maputo e Matola)  
**Modelo comercial:** Dropshipping híbrido  

## Paleta Oficial (extraída do logótipo)

- **Laranja Principal (`--brand-orange`):** `#FF7300`
- **Laranja Hover (`--brand-orange-hover`):** `#E56500`
- **Creme Suave (`--brand-orange-soft`):** `#FFF6EF`
- **Tonalidade Clara (`--brand-orange-tint`):** `#FFEDDF`
- **Borda Laranja (`--brand-orange-border`):** `#FFD6B4`
- **Preto / Tinta (`--brand-ink`):** `#111111`
- **Branco Fundo (`--background`):** `#FFFFFF`

## Estrutura do Projecto

- `frontend/` — Next.js (App Router), TypeScript, Tailwind CSS v4.
- `backend/` — Java 21, Spring Boot 3.4, Spring Security (JWT), Spring Data JPA, PostgreSQL / H2 (dev).
- `docker-compose.yml` — Base de dados PostgreSQL 16 para desenvolvimento local.

## Como Executar

### Frontend (Next.js)
```bash
cd frontend
npm install
npm run dev
```
Aceder em `http://localhost:3000`.

### Backend (Spring Boot)
Com Maven instalado (`mvn`) ou Maven Wrapper:
```bash
cd backend
mvn spring-boot:run
```
Por omissão, o perfil `dev` usa H2 em memória (`http://localhost:8080/h2-console`).  
Para usar PostgreSQL:
```bash
docker compose up -d
SPRING_PROFILES_ACTIVE=prod JPA_DDL_AUTO=update mvn spring-boot:run
```

## Produção e Variáveis de Ambiente

- Copie `backend/.env.example` para configurar `JWT_SECRET`, `CORS_ORIGINS`, `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JPA_DDL_AUTO` e `UPLOAD_DIR`.
- Copie `frontend/.env.example` para `frontend/.env.local` (ou configure no serviço de alojamento) com `NEXT_PUBLIC_API_URL` a apontar para o domínio da API.
- Na primeira execução contra uma base de dados PostgreSQL vazia, defina `JPA_DDL_AUTO=update`; após a criação das tabelas, volte a usar `JPA_DDL_AUTO=validate`.

### Deploy com Docker (Servidor / VPS)
```bash
DB_PASSWORD="password_forte" \
JWT_SECRET="chave_secreta_aleatoria_com_32_ou_mais_caracteres" \
CORS_ORIGINS="https://noamigo.co.mz" \
NEXT_PUBLIC_API_URL="https://api.noamigo.co.mz" \
NEXT_PUBLIC_WHATSAPP_NUMBER="258840000000" \
docker compose -f docker-compose.prod.yml up -d --build
```
