import type { Grant } from '~/types/permissions'

export const scopeNames: Record<string, string> = {
  platform: 'Toute la plateforme', organization: 'Organisation', dataset: 'Jeu de données',
  reuse: 'Réutilisation', dataservice: 'API', topic: 'Bouquet', post: 'Page',
  visualization: 'Visualisation', contactpoint: 'Point de contact', harvestsource: 'Moissonneur',
}

export const targets: Record<string, string> = {
  organization: '/api/1/organizations/', dataset: '/api/2/datasets/', reuse: '/api/2/reuses/',
  dataservice: '/api/1/dataservices/', topic: '/api/2/topics/', post: '/api/1/posts/',
  visualization: '/api/1/visualizations/', contactpoint: '/api/1/contacts/', harvestsource: '/api/1/harvest/sources/',
}

const subjects: Record<string, string> = {
  ...scopeNames, resource: 'Ressource', discussion: 'Discussion', legal: 'Notification juridique',
  user: 'Utilisateur', ownership: 'Propriété', communityresource: 'Ressource communautaire',
  transfer: 'Transfert', harvest: 'Moissonnage', report: 'Signalement', job: 'Tâche',
  site: 'Site', article: 'Article',
}

const actions: Record<string, string> = {
  create: 'Créer', update: 'Modifier', change_visibility: 'Changer la visibilité',
  archive: 'Archiver', delete: 'Supprimer', restore: 'Restaurer', reorder_resources: 'Réordonner les ressources',
  update_metadata: 'Modifier les métadonnées', replace: 'Remplacer le fichier ou le lien',
  write_checks: 'Écrire les contrôles (check:*)', write_analysis: 'Écrire les analyses (analysis:*)',
  write_csv_export: 'Écrire les exports CSV', write_validation_report: 'Écrire les rapports de validation',
  write_dcat: 'Écrire les métadonnées DCAT', write_spatial_analysis: 'Écrire les analyses géographiques',
  write_transport: 'Écrire les métadonnées transport', write_ecologie: 'Écrire les métadonnées écologie',
  write_recommendations: 'Écrire les recommandations', write_reserved_extras: 'Écrire les métadonnées réservées',
  speak_as_organization: 'Parler au nom de l’organisation', close: 'Clore', delete_message: 'Supprimer un message',
  send_notice: 'Envoyer une notification juridique', read_email: 'Voir les adresses e-mail', reassign: 'Changer de propriétaire',
  preview: 'Prévisualiser', run: 'Exécuter', validate: 'Valider', request: 'Demander', respond: 'Accepter ou refuser',
  manage_members: 'Gérer les membres', manage_roles: 'Gérer les rôles', manage_tokens: 'Gérer les clés d’API',
  schedule: 'Planifier', force_run: 'Forcer l’exécution', read_errors: 'Voir les erreurs', mint_doi: 'Attribuer un DOI',
  analyze: 'Analyser', manage_badges: 'Gérer les badges', feature: 'Mettre en avant', read: 'Consulter',
  handle: 'Traiter', manage: 'Gérer', list: 'Lister', rotate_password: 'Réinitialiser le mot de passe',
  change_status: 'Changer le statut',
}

export function permissionName(permission: string) {
  const [subject, verb] = permission.split(':')
  return `${subjects[subject] || subject} · ${actions[verb] || verb}`
}

export function grantName(grant: Grant) {
  if (grant.permission !== undefined) return permissionName(grant.permission)
  return ({ moderator: 'Modérateur', editor: 'Éditeur' } as Record<string, string>)[grant.role] || grant.role
}
