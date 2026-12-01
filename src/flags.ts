import { flag } from "@vercel/flags/next";
import { createAPIFlagAdapter } from "./utils/gatewayFlagAdapter";

const adapter = createAPIFlagAdapter()<boolean, never>();

export const isSDEConciergeServiceEnquiryEnabled = flag({
    key: "SDEConciergeServiceEnquiry",
    adapter,
});

export const isAliasesEnabled = flag({
    key: "Aliases",
    adapter,
});

export const isNhsSdeApplicationsEnabled = flag({
    key: "NhsSdeApplicationsEnabled",
    adapter,
});

export const isWidgetsEnabled = flag({
    key: "Widgets",
    adapter,
});

export const isCohortDiscoveryServiceEnabled = flag({
    key: "CohortDiscoveryService",
    adapter,
});

export const isRQuestEnabled = flag({
    key: "RQuest",
    adapter,
});

export const isCustodianDashboardEnabled = flag({
    key: "V3_CustodianDashboard",
    adapter,
});

export const isExperimentsEnabled = flag({
    key: "POC_FeedbackExperiments",
    adapter,
});

export const isSafePeopleRegistrySSOEnabled = flag({
    key: "SafePeopleRegistrySSOEnabled",
    adapter,
});

export const isLoginDisabled = flag({
    key: "LoginDisabled",
    adapter,
});

// Per-provider sign-in kill switches. Each is enforced by the API as well -
// hiding a button here stops people starting a login through a provider that
// is failing, but only the API can refuse one already in flight.
export const isLoginGoogleEnabled = flag({
    key: "LoginGoogleEnabled",
    adapter,
});

export const isLoginAzureEnabled = flag({
    key: "LoginAzureEnabled",
    adapter,
});

export const isLoginLinkedInEnabled = flag({
    key: "LoginLinkedInEnabled",
    adapter,
});

export const isLoginOpenAthensEnabled = flag({
    key: "LoginOpenAthensEnabled",
    adapter,
});

export const isLoginRegistryEnabled = flag({
    key: "LoginRegistryEnabled",
    adapter,
});

/**
 * Renders /dataset/[id] from native GWDM with the schema-driven templates
 * instead of the HDRUK-translated page. Off by default; flip per environment,
 * or per user via Pennant, with no deploy.
 */
export const isGwdmDatasetPageEnabled = flag({
    key: "GwdmDatasetPage",
    adapter,
});

export const isSchemaOnboardingFormEnabled = flag({
    key: "SchemaOnboardingForm",
    adapter,
});

export const isSchemaOnboardingFormSelectorEnabled = flag({
    key: "SchemaOnboardingFormSelector",
    adapter,
});

export const isCollaborativeMetadataOnboardingEnabled = flag({
    key: "CollaborativeMetadataOnboarding",
    adapter,
});

// The ABPI BioBanks tile and page. Shares the API's RenderSchemaABPI flag, so
// one switch turns on the ABPI data, the homepage tile and the landing page
// together (the survey is embargoed until 2027-01-11).
export const isAbpiBiobanksEnabled = flag({
    key: "RenderSchemaABPI",
    adapter,
});
