// Regras de domínio do EcoGuide: funções puras, sem chamadas a APIs,
// sem acesso à base de dados e sem estado. Tudo o que é "regra do jogo"
// (pontos, medalhas, distâncias) vive aqui e pode ser testado isolado.

// Pontos por saco reciclado, por cor do ecoponto.
export const POINTS_PER_SACK = Object.freeze({
  yellow: 15, // Plástico/Metal
  green: 10, // Vidro
  blue: 5, // Papel/Cartão
});

// Teto de sacos por categoria num registo (evita valores absurdos e
// o overflow das colunas smallint da base de dados).
export const MAX_SACKS_PER_CATEGORY = 100;

// Medalhas/níveis: um nível a cada 50 pontos.
export const BADGES = [
  { level: 1, title: 'Eco-Iniciante', minPoints: 0, icon: '🌱' },
  { level: 2, title: 'Reciclador Júnior', minPoints: 50, icon: '🌿' },
  { level: 3, title: 'Amigo do Ambiente', minPoints: 100, icon: '♻️' },
  { level: 4, title: 'Guardião do Papel', minPoints: 150, icon: '📘' },
  { level: 5, title: 'Protetor do Plástico', minPoints: 200, icon: '🟡' },
  { level: 6, title: 'Mestre do Vidro', minPoints: 250, icon: '🟢' },
  { level: 7, title: 'Defensor Energético', minPoints: 300, icon: '🔋' },
  { level: 8, title: 'Eco-Ativista', minPoints: 350, icon: '🌍' },
  { level: 9, title: 'Guardião da Floresta', minPoints: 400, icon: '🌳' },
  { level: 10, title: 'Protetor dos Oceanos', minPoints: 450, icon: '💧' },
  { level: 11, title: 'Herói Sustentável', minPoints: 500, icon: '⭐' },
];

// Normaliza as quantidades de sacos vindas da UI (strings dos inputs)
// para inteiros não negativos.
export function normalizeSacks({ sacksYellow = 0, sacksGreen = 0, sacksBlue = 0 } = {}) {
  return {
    yellow: Math.max(0, parseInt(sacksYellow, 10) || 0),
    green: Math.max(0, parseInt(sacksGreen, 10) || 0),
    blue: Math.max(0, parseInt(sacksBlue, 10) || 0),
  };
}

export function calculateSacksPoints(sacks) {
  const { yellow, green, blue } = normalizeSacks(sacks);
  return (
    yellow * POINTS_PER_SACK.yellow +
    green * POINTS_PER_SACK.green +
    blue * POINTS_PER_SACK.blue
  );
}

// Constrói o registo a gravar na tabela recycle_records, validando as
// regras mínimas (pelo menos 1 saco e sessão iniciada).
export function buildRecycleRecordPayload({
  sacksYellow,
  sacksGreen,
  sacksBlue,
  userId,
  ecopontoId = null,
}) {
  const { yellow, green, blue } = normalizeSacks({ sacksYellow, sacksGreen, sacksBlue });

  if (yellow + green + blue <= 0) {
    throw new Error('Introduz pelo menos 1 saco em uma das categorias.');
  }
  if (
    yellow > MAX_SACKS_PER_CATEGORY ||
    green > MAX_SACKS_PER_CATEGORY ||
    blue > MAX_SACKS_PER_CATEGORY
  ) {
    throw new Error(`Máximo de ${MAX_SACKS_PER_CATEGORY} sacos por categoria.`);
  }
  if (!userId) {
    throw new Error('Tens de iniciar sessão para registar reciclagem.');
  }

  return {
    sacks_yellow: yellow,
    sacks_green: green,
    sacks_blue: blue,
    points_earned: calculateSacksPoints({
      sacksYellow: yellow,
      sacksGreen: green,
      sacksBlue: blue,
    }),
    user_id: userId,
    ecoponto_id: ecopontoId,
  };
}

// Só os ecopontos da base de dados têm id numérico; os externos
// (Google Places/OpenStreetMap) têm ids de texto e não podem ser
// referenciados na foreign key recycle_records.ecoponto_id.
export function normalizeEcopontoId(ecopontoId) {
  return typeof ecopontoId === 'number' || /^\d+$/.test(String(ecopontoId || ''))
    ? Number(ecopontoId)
    : null;
}

export function getBadgeProgress(totalPoints = 0) {
  const pts = Number(totalPoints) || 0;
  let current = BADGES[0];
  let next = BADGES[1] || null;

  for (let i = 0; i < BADGES.length; i++) {
    if (pts >= BADGES[i].minPoints) {
      current = BADGES[i];
      next = BADGES[i + 1] || null;
    }
  }

  const progressRatio = next
    ? Math.min(1, Math.max(0, (pts - current.minPoints) / (next.minPoints - current.minPoints)))
    : 1;

  return { current, next, progressRatio };
}

// Distância em km entre duas coordenadas (fórmula de Haversine).
export function getDistanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return earthRadiusKm * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

// Junta os ecopontos externos (Places/OpenStreetMap) com os da base de
// dados: acrescenta a distância a cada um, descarta duplicados da BD a
// menos de 30 m de um externo, filtra pelo raio e ordena por distância.
export function mergeNearbyEcopontos({
  external,
  fromDatabase,
  latitude,
  longitude,
  radiusMeters,
}) {
  const databaseWithDistance = fromDatabase
    .filter((ecoponto) => !ecoponto.external)
    .map((ecoponto) => ({
      ...ecoponto,
      distanceKm: getDistanceKm(
        latitude,
        longitude,
        Number(ecoponto.latitude),
        Number(ecoponto.longitude)
      ),
    }));

  const combined = [...external];
  for (const databaseEcoponto of databaseWithDistance) {
    const duplicatesExternal = combined.some(
      (externalEcoponto) =>
        getDistanceKm(
          externalEcoponto.latitude,
          externalEcoponto.longitude,
          databaseEcoponto.latitude,
          databaseEcoponto.longitude
        ) < 0.03
    );
    if (!duplicatesExternal && databaseEcoponto.distanceKm <= radiusMeters / 1000) {
      combined.push(databaseEcoponto);
    }
  }

  combined.sort((a, b) => a.distanceKm - b.distanceKm);
  databaseWithDistance.sort((a, b) => a.distanceKm - b.distanceKm);

  return { combined, databaseWithDistance };
}
