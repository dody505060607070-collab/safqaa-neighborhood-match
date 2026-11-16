/** "New or used" only makes sense for built homes, never land, offices or shops. */
export type Condition = "new" | "used";
export const CONDITION_TYPES = ["apartment", "villa", "floor", "rest_house", "chalet"] as const;
export const conditionApplies = (type?: string) => !!type && (CONDITION_TYPES as readonly string[]).includes(type);
export const conditionLabel = (c?: string) => (c === "new" ? "جديد" : c === "used" ? "مستعمل" : "");
/** A request's type step is complete only when a required condition was chosen. */
export const conditionReady = (type?: string, condition?: string) => !conditionApplies(type) || condition === "new" || condition === "used";
