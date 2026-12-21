import { RouteName } from "./routeName";

export const TRIGGER_EVENT_FIELD = "trigger_event";
export const TRIGGER_TARGET_FIELD = "trigger_target";

export enum ExperimentEvent {
    SECTION_ENTER = "section.enter",
    SECTION_LEAVE = "section.leave",
    SECTION_VIEW = "section.view",
}

export const DATASET_FORM_PAGES = new RegExp(
    `/${RouteName.ACCOUNT}/${RouteName.TEAM}/[^/]+/${RouteName.DATASETS}/[^/]+|/collab/[^/]+`
);

export const DATASET_PAGE = new RegExp(`(^|/)${RouteName.DATASET_ITEM}/[^/]+`);

export const BOOKMARK_PAGES = new RegExp(
    `(^|/)(${[
        RouteName.DATASET_ITEM,
        RouteName.COLLECTION_ITEM,
        RouteName.TOOL_ITEM,
        RouteName.DATA_USE_ITEM,
        RouteName.PUBLICATION,
        RouteName.DATA_CUSTODIANS_ITEM,
        RouteName.DATA_CUSTODIAN_NETWORK_ITEM,
    ].join("|")})/[^/]+`
);
