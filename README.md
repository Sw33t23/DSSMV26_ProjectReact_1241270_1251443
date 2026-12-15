# DSSMV_ProjectReact_1241270_1251443

**EcoGuide** — aplicação móvel de gamificação de reciclagem, desenvolvida
em React Native (Expo) para a unidade curricular de DSSMV (Desenvolvimento
de Software e Sistemas Móveis), LETI/ISEP.

O utilizador regista-se, encontra ecopontos perto da sua localização GPS,
regista os sacos reciclados por cor (amarelo/plástico 15 pts, verde/vidro
10 pts, azul/papel 5 pts por saco), ganha pontos
e medalhas, consulta o histórico de registos (com edição e remoção) e vê
o ranking global de utilizadores.

## Arquitetura — Flux

A aplicação segue o padrão arquitetural **Flux**, com fluxo de dados
unidirecional. Todo o código é funcional (componentes e módulos com
funções, sem classes):

```
View (App.js + src/screens)
  │  chama action creators; nunca altera o estado diretamente
  ▼
Action Creators (src/flux/actions)
  │  authActions · ecopontoActions · recycleActions
  │  leaderboardActions · appActions
  │  falam com os serviços/repositórios e despacham ações
  ▼
Dispatcher (src/flux/Dispatcher.js)
  │  entrega cada ação às stores registadas
  ▼
EcoStore (src/flux/EcoStore.js)
  │  única a guardar e alterar o estado global (reducer puro)
  ▼
View volta a renderizar com o novo estado
```

### Camadas

| Pasta | Responsabilidade |
|---|---|
| `EcoGuideApp/App.js`, `src/screens/` | UI apenas: renderização e estado local de cada ecrã |
| `src/flux/` | Dispatcher, EcoStore e tipos de ação |
| `src/flux/actions/` | Action creators, um ficheiro por área (auth, ecopontos, reciclagem, ranking) |
| `src/domain/ecoRules.js` | Regras puras: pontos por saco, medalhas, distâncias, validações |
| `src/services/repositories/` | Acesso às tabelas do Supabase (`users`, `ecopontos`, `recycle_records`) |
| `src/services/` | Cliente Supabase, sessão persistida, GPS (`expo-location`) e APIs externas de ecopontos (Google Places, com fallback OpenStreetMap/Overpass) |

As screens não chamam o Supabase nem as APIs externas diretamente, e os
repositórios não conhecem o Flux: quem liga as duas pontas são os action
creators.

## Como correr

```bash
cd EcoGuideApp
npm install
npx expo start
```

É necessário um ficheiro `.env` em `EcoGuideApp/` com:

```
EXPO_PUBLIC_SUPABASE_URL=...
EXPO_PUBLIC_SUPABASE_ANON_KEY=...
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=...   # opcional; sem ela usa OpenStreetMap
```
