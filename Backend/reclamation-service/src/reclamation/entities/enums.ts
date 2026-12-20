// Statuts possibles d'une réclamation
export enum ReclamationStatus {
  OUVERTE = 'OUVERTE',
  EN_COURS = 'EN_COURS',
  RESOLUE = 'RESOLUE',
  REJETEE = 'REJETEE',
}

// Qui a écrit le message (le front attend CLIENT ou SUPPORT)
export enum MessageSender {
  CLIENT = 'CLIENT',
  SUPPORT = 'SUPPORT',
}