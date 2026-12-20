// Modes de jeu disponibles (seul 'training' est actif en V1, les autres préparent le multijoueur)
export const GAME_MODES = [
  {
    id: 'training',
    name: 'Entraînement',
    subtitle: 'Duel contre le bot (IA)',
    icon: '🤖',
    enabled: true,
    badge: 'Disponible',
  },
  {
    id: 'normal_1v1',
    name: 'Normal 1vs1',
    subtitle: 'Match rapide en ligne',
    icon: '⚔️',
    enabled: false,
    badge: 'Bientôt',
  },
  {
    id: 'normal_2v2',
    name: 'Normal 2vs2',
    subtitle: 'Combat en équipe en ligne',
    icon: '🛡️',
    enabled: false,
    badge: 'Bientôt',
  },
  {
    id: 'ranked',
    name: 'Compétitif',
    subtitle: 'Classement & saisons',
    icon: '🏆',
    enabled: false,
    badge: 'Bientôt',
  },
];
