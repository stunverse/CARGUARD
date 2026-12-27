// =====================================================================
// CarGuard AI — Guided symptom catalogue (diagnosis entry: "symptôme")
//
// Each symptom maps to the most likely causes, each linked (when possible)
// to a repair operation code so the engine can show a price straight away.
// Rule-based so it's instant and reliable; the audio/photo entries use AI.
// =====================================================================

export type Likelihood = "high" | "medium" | "low";
export type Urgency = "ok" | "soon" | "stop";
export type CauseSeverity = "low" | "moderate" | "high" | "critical";

export interface SymptomCause {
  label: { fr: string; en: string };
  likelihood: Likelihood;
  severity: CauseSeverity;
  urgency: Urgency;
  explanation: { fr: string; en: string };
  operationCode?: string; // links to repair/operations.ts for pricing
}

export interface Symptom {
  code: string;
  label: { fr: string; en: string };
  emoji: string;
  causes: SymptomCause[];
}

export const SYMPTOMS: Symptom[] = [
  {
    code: "overheat",
    emoji: "🌡️",
    label: { fr: "La température monte / ça chauffe", en: "Temperature rising / overheating" },
    causes: [
      { label: { fr: "Thermostat bloqué", en: "Stuck thermostat" }, likelihood: "high", severity: "moderate", urgency: "soon", explanation: { fr: "Cause fréquente et peu coûteuse de surchauffe.", en: "Common, cheap cause of overheating." }, operationCode: "thermostat" },
      { label: { fr: "Pompe à eau", en: "Water pump" }, likelihood: "medium", severity: "high", urgency: "soon", explanation: { fr: "Une pompe faible ne fait plus circuler le liquide.", en: "A weak pump no longer circulates coolant." }, operationCode: "pompe_eau" },
      { label: { fr: "Radiateur / ventilateur", en: "Radiator / fan" }, likelihood: "medium", severity: "moderate", urgency: "soon", explanation: { fr: "Radiateur bouché ou ventilateur HS.", en: "Clogged radiator or dead fan." }, operationCode: "radiateur" },
      { label: { fr: "Joint de culasse", en: "Head gasket" }, likelihood: "low", severity: "critical", urgency: "stop", explanation: { fr: "Si fumée blanche + perte de liquide : grave.", en: "If white smoke + coolant loss: serious." }, operationCode: "joint_culasse" },
    ],
  },
  {
    code: "smoke_white",
    emoji: "💨",
    label: { fr: "Fumée blanche à l'échappement", en: "White exhaust smoke" },
    causes: [
      { label: { fr: "Joint de culasse", en: "Head gasket" }, likelihood: "high", severity: "critical", urgency: "stop", explanation: { fr: "Fumée blanche persistante = liquide de refroidissement brûlé.", en: "Persistent white smoke = coolant being burned." }, operationCode: "joint_culasse" },
      { label: { fr: "Vapeur normale à froid", en: "Normal cold-weather vapour" }, likelihood: "medium", severity: "low", urgency: "ok", explanation: { fr: "Si elle disparaît une fois chaud, c'est normal.", en: "If it clears once warm, it's normal." } },
    ],
  },
  {
    code: "smoke_blue",
    emoji: "💨",
    label: { fr: "Fumée bleue à l'échappement", en: "Blue exhaust smoke" },
    causes: [
      { label: { fr: "Turbo usé", en: "Worn turbo" }, likelihood: "high", severity: "high", urgency: "soon", explanation: { fr: "Le turbo laisse passer de l'huile dans l'admission.", en: "The turbo lets oil into the intake." }, operationCode: "turbo" },
      { label: { fr: "Segmentation / joints de soupapes", en: "Rings / valve seals" }, likelihood: "medium", severity: "high", urgency: "soon", explanation: { fr: "Consommation d'huile moteur.", en: "Engine oil consumption." }, operationCode: "joint_culasse" },
    ],
  },
  {
    code: "smoke_black",
    emoji: "🏭",
    label: { fr: "Fumée noire à l'échappement", en: "Black exhaust smoke" },
    causes: [
      { label: { fr: "Vanne EGR encrassée", en: "Clogged EGR valve" }, likelihood: "high", severity: "moderate", urgency: "soon", explanation: { fr: "Mauvaise combustion, fréquent sur diesel.", en: "Poor combustion, common on diesels." }, operationCode: "egr" },
      { label: { fr: "FAP saturé", en: "Saturated DPF" }, likelihood: "medium", severity: "moderate", urgency: "soon", explanation: { fr: "Filtre à particules colmaté.", en: "Clogged particulate filter." }, operationCode: "fap" },
      { label: { fr: "Injecteur défaillant", en: "Faulty injector" }, likelihood: "medium", severity: "high", urgency: "soon", explanation: { fr: "Surdosage de carburant.", en: "Fuel over-delivery." }, operationCode: "injecteur" },
    ],
  },
  {
    code: "knock_cold",
    emoji: "🔨",
    label: { fr: "Claquement au démarrage à froid", en: "Knocking at cold start" },
    causes: [
      { label: { fr: "Chaîne de distribution détendue", en: "Stretched timing chain" }, likelihood: "high", severity: "high", urgency: "soon", explanation: { fr: "Cliquetis les premières secondes puis ça se calme.", en: "Rattle in the first seconds, then calms." }, operationCode: "distribution_chaine" },
      { label: { fr: "Injecteurs (diesel)", en: "Injectors (diesel)" }, likelihood: "medium", severity: "moderate", urgency: "soon", explanation: { fr: "Cognement diesel plus fort que la normale.", en: "Louder-than-normal diesel knock." }, operationCode: "injecteur" },
      { label: { fr: "Usure bas moteur", en: "Bottom-end wear" }, likelihood: "low", severity: "critical", urgency: "stop", explanation: { fr: "Claquement profond et régulier qui persiste à chaud : grave.", en: "Deep regular knock that persists when warm: serious." } },
    ],
  },
  {
    code: "rough_idle",
    emoji: "📳",
    label: { fr: "Ralenti irrégulier / ça tremble", en: "Rough idle / shaking" },
    causes: [
      { label: { fr: "Bougies de préchauffage", en: "Glow plugs" }, likelihood: "medium", severity: "low", urgency: "ok", explanation: { fr: "Sur diesel, démarrage et ralenti difficiles.", en: "On diesel, hard start and rough idle." }, operationCode: "bougies_prechauffage" },
      { label: { fr: "Injecteur", en: "Injector" }, likelihood: "medium", severity: "moderate", urgency: "soon", explanation: { fr: "Un injecteur faible fait tousser le moteur.", en: "A weak injector makes the engine stumble." }, operationCode: "injecteur" },
      { label: { fr: "Vanne EGR", en: "EGR valve" }, likelihood: "medium", severity: "moderate", urgency: "soon", explanation: { fr: "EGR grippée = ralenti instable.", en: "Sticking EGR = unstable idle." }, operationCode: "egr" },
    ],
  },
  {
    code: "power_loss",
    emoji: "🐢",
    label: { fr: "Perte de puissance / mode dégradé", en: "Power loss / limp mode" },
    causes: [
      { label: { fr: "Turbo", en: "Turbo" }, likelihood: "high", severity: "high", urgency: "soon", explanation: { fr: "Baisse de suralimentation.", en: "Drop in boost pressure." }, operationCode: "turbo" },
      { label: { fr: "FAP / EGR", en: "DPF / EGR" }, likelihood: "high", severity: "moderate", urgency: "soon", explanation: { fr: "Dépollution colmatée → mode dégradé.", en: "Clogged emissions system → limp mode." }, operationCode: "fap" },
      { label: { fr: "Injecteur", en: "Injector" }, likelihood: "medium", severity: "moderate", urgency: "soon", explanation: { fr: "Injection défaillante.", en: "Faulty injection." }, operationCode: "injecteur" },
    ],
  },
  {
    code: "whistle",
    emoji: "🎵",
    label: { fr: "Sifflement qui monte avec le régime", en: "Whistle rising with revs" },
    causes: [
      { label: { fr: "Fuite de turbo / durite", en: "Turbo / hose leak" }, likelihood: "high", severity: "high", urgency: "soon", explanation: { fr: "Sifflement + perte de puissance.", en: "Whistle + power loss." }, operationCode: "turbo" },
      { label: { fr: "Courroie d'accessoires", en: "Accessory belt" }, likelihood: "low", severity: "low", urgency: "ok", explanation: { fr: "Un couinement plutôt qu'un sifflement aigu.", en: "A squeal rather than a high whistle." }, operationCode: "courroie_accessoire" },
    ],
  },
  {
    code: "brake_noise",
    emoji: "🛞",
    label: { fr: "Grincement / vibration au freinage", en: "Grinding / vibration when braking" },
    causes: [
      { label: { fr: "Plaquettes usées", en: "Worn pads" }, likelihood: "high", severity: "moderate", urgency: "soon", explanation: { fr: "Grincement métallique = plaquettes en fin de vie.", en: "Metallic grinding = pads at end of life." }, operationCode: "plaquettes_av" },
      { label: { fr: "Disques voilés", en: "Warped discs" }, likelihood: "medium", severity: "moderate", urgency: "soon", explanation: { fr: "Vibrations dans la pédale = disques à remplacer.", en: "Pedal vibration = discs to replace." }, operationCode: "disques_plaquettes_av" },
    ],
  },
  {
    code: "battery_light",
    emoji: "🔋",
    label: { fr: "Voyant batterie allumé", en: "Battery warning light on" },
    causes: [
      { label: { fr: "Alternateur", en: "Alternator" }, likelihood: "high", severity: "high", urgency: "soon", explanation: { fr: "Ne recharge plus la batterie → panne imminente.", en: "No longer charging the battery → imminent breakdown." }, operationCode: "alternateur" },
      { label: { fr: "Batterie en fin de vie", en: "End-of-life battery" }, likelihood: "medium", severity: "low", urgency: "soon", explanation: { fr: "À tester en priorité (moins cher).", en: "Test first (cheaper)." }, operationCode: "batterie" },
    ],
  },
  {
    code: "clutch_slip",
    emoji: "🦶",
    label: { fr: "L'embrayage patine ou broute", en: "Clutch slips or judders" },
    causes: [
      { label: { fr: "Embrayage usé", en: "Worn clutch" }, likelihood: "high", severity: "high", urgency: "soon", explanation: { fr: "Patinage en accélérant sur rapport élevé.", en: "Slipping when accelerating in high gear." }, operationCode: "embrayage" },
      { label: { fr: "Volant moteur bi-masse", en: "Dual-mass flywheel" }, likelihood: "medium", severity: "high", urgency: "soon", explanation: { fr: "Broutage + cliquetis au ralenti.", en: "Judder + rattle at idle." }, operationCode: "embrayage_volant" },
    ],
  },
  {
    code: "hard_start",
    emoji: "🔑",
    label: { fr: "Démarrage difficile", en: "Hard to start" },
    causes: [
      { label: { fr: "Batterie faible", en: "Weak battery" }, likelihood: "high", severity: "low", urgency: "soon", explanation: { fr: "À tester en premier.", en: "Test first." }, operationCode: "batterie" },
      { label: { fr: "Démarreur", en: "Starter motor" }, likelihood: "medium", severity: "moderate", urgency: "soon", explanation: { fr: "Clac sans que le moteur ne lance.", en: "Click without the engine cranking." }, operationCode: "demarreur" },
      { label: { fr: "Bougies de préchauffage (diesel)", en: "Glow plugs (diesel)" }, likelihood: "medium", severity: "low", urgency: "ok", explanation: { fr: "Démarrage à froid laborieux.", en: "Laboured cold start." }, operationCode: "bougies_prechauffage" },
    ],
  },
  {
    code: "coolant_loss",
    emoji: "💧",
    label: { fr: "Je remets souvent du liquide de refroidissement", en: "Frequently topping up coolant" },
    causes: [
      { label: { fr: "Joint de culasse", en: "Head gasket" }, likelihood: "medium", severity: "critical", urgency: "stop", explanation: { fr: "Surtout si mayonnaise sous le bouchon d'huile.", en: "Especially with mayonnaise under the oil cap." }, operationCode: "joint_culasse" },
      { label: { fr: "Durite / radiateur qui fuit", en: "Leaking hose / radiator" }, likelihood: "high", severity: "moderate", urgency: "soon", explanation: { fr: "Fuite externe à localiser.", en: "External leak to locate." }, operationCode: "radiateur" },
      { label: { fr: "Pompe à eau", en: "Water pump" }, likelihood: "medium", severity: "moderate", urgency: "soon", explanation: { fr: "Fuite au niveau de la pompe.", en: "Leak at the pump." }, operationCode: "pompe_eau" },
    ],
  },
];

export function findSymptom(code: string): Symptom | undefined {
  return SYMPTOMS.find((s) => s.code === code);
}
