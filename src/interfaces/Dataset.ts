import type { Publication, PublicationHasDatasetVersion } from "./Publication";
import type { Team } from "./Team";

type DatasetStatus = "ARCHIVED" | "ACTIVE" | "DRAFT";
type CreateOrigin = "GMI" | "MANUAL" | "API" | "COLLAB";

interface StructuralMetadataValue {
    name: string;
    frequency: number;
    description: string | null;
}

interface StructuralMetadataColumn {
    name: string;
    description: string;
    dataType: string;
    sensitive: boolean;
    values: StructuralMetadataValue[];
}

interface StructuralMetadata {
    name: string;
    description: string;
    columns: StructuralMetadataColumn[];
}

interface StructuralMetadataPublicSchema {
    tables: StructuralMetadata[];
    syntheticDataWebLink: string[];
}

interface DemographicGeneric {
    bin: string;
    count: number;
}

interface DemographicDisease {
    diseaseCode: string;
    diseaseCodeVocabulary?: string;
    count: number;
}

interface Demographics {
    age: DemographicGeneric[] | null;
    ethnicity: DemographicGeneric[] | null;
    disease: DemographicDisease[] | null;
}

interface Revision {
    version: string;
    url: string;
}

interface Metadata {
    summary: {
        abstract: string;
        contactPoint: string;
        controlledKeywords: string;
        description: string;
        doiName: string;
        keywords: string[];
        datasetAliases?: string | string[] | null;
        shortTitle: string;
        title: string;
        populationSize: number | null;
        publisher: {
            gatewayId: string | number;
            publisherName: string;
            name?: string;
        };
    };
    required: {
        version: string;
    };
    accessibility: {
        access: {
            deliveryLeadTime: string;
            jurisdiction: string;
            dataController: string;
            dataProcessor: string;
            accessRights: string;
            accessService: string;
            accessRequestCost: string;
        };
        usage: {
            dataUseLimitation: string;
            dataUseRequirement: string;
            resourceCreator: string;
        };
        formatAndStandards: {
            vocabularyEncodingSchemes: string;
            conformsTo: string;
            languages: string;
            formats: string;
        };
    };
    provenance: {
        origin: {
            collectionSituation: string | undefined;
            datasetType: string[];
            datasetSubType: string[];
        };
        temporal: {
            startDate: string | undefined;
            endDate: string | undefined;
        };
    };
    enrichmentAndLinkage: {
        associatedMedia: string;
        isReferenceIn: string;
        tools: string[];
        datasetLinkage: {
            isDerivedFrom: string;
            isPartOf: string;
            linkedDatasets: string[];
            isMemberOf: string;
        };
        investigations: string[];
        isGeneratedUsing: string;
        dataUses: string[];
    };
    /** Search "mini" view extras, computed by the API's DatasetHydrator. */
    additional?: {
        containsBioSamples?: boolean;
        hasTechnicalMetadata?: boolean;
        /** Facts the record's partner shows on its card; null for none. */
        partner?: PartnerCardFacts | null;
    };
    observations?: [
        {
            disambiguatingDescription: string;
            measuredProperty: string;
            measuredValue: number;
            observationDate: string;
            observedNode: string;
        }
    ];
    structuralMetadata?: StructuralMetadataPublicSchema;
    revisions: Revision[];
    demographicFrequency: Demographics;
    coverage: {
        datasetCompleteness: string;
    };
}

export interface ReducedLinkedDatasetVersions {
    id: number;
    dataset_id: number;
    title: string;
    shortTitle: string;
    pivot: {
        dataset_version_source_id: number;
        dataset_version_target_id: number;
        linkage_type: string;
    };
}

interface LinkedDatasetVersions {
    id: string;
    pivot: {
        linkage_type: string;
    };
    metadata: Metadata;
}

interface MetadataMax {
    metadata: Metadata;
    gwdmVersion: string;
}
interface VersionItem {
    id: number;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
    dataset_id: number;
    metadata: MetadataMax;
    version: number;
    publications: Publication[];
    linked_dataset_versions: LinkedDatasetVersions[];
    reduced_linked_dataset_versions: ReducedLinkedDatasetVersions[];
    shortTitle?: string;
    dataCustodian?: string;
    /** The GWDM version this row is stored in - selects the API handler. */
    gwdm_version?: string;
}

/**
 * The format of `versions[].metadata`, as reported by the API. Native GWDM
 * unless a translation was explicitly requested.
 */
interface DatasetSchemaInfo {
    model: string;
    version: string | null;
}

export interface ReducedDataset {
    id: number;
    dataset_id: number; // always show this
    shortTitle: string;
    populationSize: number;
    datasetType: string;
    dataCustodian: string;
}

interface Linkage {
    title: string;
    url?: string;
    dataset_id?: number;
    linkage_type: string;
}

interface Dataset {
    id: number;
    team_id: number;
    user_id: number;
    status: DatasetStatus;
    pid: string | null;
    versions: VersionItem[];
    updated: string;
    updated_at: string;
    create_origin: CreateOrigin;
    latest_metadata?: VersionItem;
    durs_count: number;
    publications_count: number;
    tools_count: number;
    collections_count: number;
    publications: PublicationHasDatasetVersion[];
    team: Team;
    name?: string;
    is_cohort_discovery: boolean;
    linkages?: Linkage[];
    /** The partner context that owns this dataset, e.g. "HDRUK" or "CRUK". */
    partner_context?: string;
    schema?: DatasetSchemaInfo;
    /**
     * The schema the latest version was submitted in - its ingestion format,
     * e.g. HDRUK 4.1.0 - or null when not recorded. Never GWDM's storage model.
     */
    source_schema?: DatasetSchemaInfo | null;
    /**
     * What the dataset's partner extension adds for its page, shaped by the
     * partner (the API's App\Partners); null when there is nothing to add.
     * Read by that partner's template, not by shared code.
     */
    partner_extras?: Record<string, unknown> | null;
}

/**
 * A search result's partner card facts, from the API's partner extension
 * for the record's partner context. `facts` is shaped by the partner and
 * read by that partner's own components.
 */
export interface PartnerCardFacts {
    context: string;
    facts: Record<string, unknown>;
}

interface DataCustodianDataset {
    id: number;
    is_cohort_discovery: boolean;
    populationSize: number;
    title?: string;
    name?: string;
    datasetType: string;
    team_id?: string;
    team?: { id: number; name: string };
}

interface NewDataset extends Omit<Dataset, "versions" | "id"> {
    metadata: { metadata: Metadata };
}

export type {
    DataCustodianDataset,
    Dataset,
    DatasetSchemaInfo,
    DatasetStatus,
    Metadata,
    MetadataMax,
    NewDataset,
    VersionItem,
    StructuralMetadata,
    StructuralMetadataColumn,
    StructuralMetadataPublicSchema,
    CreateOrigin,
    Revision,
    Demographics,
    DemographicDisease,
    DemographicGeneric,
    Linkage,
};
