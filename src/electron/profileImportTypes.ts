export interface ImportableService {
  serviceId: string;
  name: string;
  recipeId: string;
  hasSession: boolean;
}

export interface ProfileImportPlan {
  serviceIds: string[];
  includeSessions: boolean;
  merge: boolean;
}
