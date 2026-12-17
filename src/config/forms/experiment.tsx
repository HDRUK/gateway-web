import { ExperimentDefinition } from "@hdruk/experiments";
import * as yup from "yup";
import {
    AdminExperiment,
    ExperimentFormValues,
    ExperimentPayload,
} from "@/interfaces/Experiment";
import { OptionsType, ValueType } from "@/components/Autocomplete/Autocomplete";
import {
    BOOKMARK_PAGES,
    DATASET_FORM_PAGES,
    DATASET_PAGE,
    ExperimentEvent,
    TRIGGER_EVENT_FIELD,
    TRIGGER_TARGET_FIELD,
} from "@/consts/experiments";
import { SearchRoundedIcon } from "@/consts/icons";
import { formatDate } from "@/utils/date";
import { datasetFields } from "@/app/[locale]/(logged-out)/dataset/[datasetId]/config";
import { getDatasetFormSectionsAction } from "@/app/actions/getDatasetFormSectionsAction";
import { inputComponents } from ".";

interface EventDefinition {
    value: ExperimentEvent;
    label: string;
    pages: RegExp;
    sections?: (paths: string[]) => OptionsType[] | Promise<OptionsType[]>;
}

const exitIntentInfo =
    "Shows when the pointer leaves through the top of the window, towards the tabs, address bar or close button. Never shows on phones or tablets, which have no pointer to track.";

const eventInfo =
    "Only on pages that report it. The dataset form reports each section as people move between them, and pages with Bookmarks report each section as people scroll to it.";

let formSections: Promise<OptionsType[]> | undefined;

const datasetFormSections = () => {
    if (!formSections) {
        formSections = getDatasetFormSectionsAction().catch(() => {
            formSections = undefined;
            return [];
        });
    }
    return formSections;
};

const datasetPageSections = (paths: string[]) =>
    paths.length > 0 && paths.every(path => DATASET_PAGE.test(path))
        ? datasetFields.map(({ sectionName }) => ({
              value: sectionName,
              label: sectionName,
          }))
        : [];

const EVENTS: EventDefinition[] = [
    {
        value: ExperimentEvent.SECTION_ENTER,
        label: "They open a form section",
        pages: DATASET_FORM_PAGES,
        sections: datasetFormSections,
    },
    {
        value: ExperimentEvent.SECTION_LEAVE,
        label: "They leave a form section",
        pages: DATASET_FORM_PAGES,
        sections: datasetFormSections,
    },
    {
        value: ExperimentEvent.SECTION_VIEW,
        label: "They scroll to a page section",
        pages: BOOKMARK_PAGES,
        sections: datasetPageSections,
    },
];

const eventsFor = (paths: string[]) =>
    EVENTS.filter(
        ({ pages }) =>
            !paths.length ||
            paths.some(path => path.includes("**") || pages.test(path))
    );

const emptyDefinition = (): ExperimentDefinition => ({
    steps: [{ id: "step-1", blocks: [] }],
});

const defaultValues: ExperimentFormValues = {
    name: "",
    definition: emptyDefinition(),
    status: "draft",
    paths: [],
    audience: "all",
    user_ids: [],
    percentage: 100,
    trigger_on: "load",
    delay_seconds: 0,
    trigger_event: ExperimentEvent.SECTION_ENTER,
    trigger_target: "",
    frequency: "untilAnswered",
    starts_at: null,
    ends_at: null,
};

const validationSchema = yup.object({
    name: yup.string().required().label("Name"),
    definition: yup.mixed<ExperimentDefinition>().required(),
    status: yup.string().required().label("Status"),
    paths: yup.array().of(yup.string()).min(1).label("Pages"),
    audience: yup.string().required().label("Audience"),
    user_ids: yup
        .array()
        .of(yup.number())
        .when("audience", {
            is: "user_ids",
            then: schema => schema.min(1),
        })
        .label("Users"),
    percentage: yup
        .number()
        .when("audience", {
            is: (audience: string) => audience !== "user_ids",
            then: schema =>
                schema
                    .typeError("Percentage must be a number")
                    .min(1)
                    .max(100)
                    .required(),
        })
        .label("Percentage"),
    trigger_on: yup.string().required().label("Show"),
    delay_seconds: yup
        .number()
        .typeError("Delay must be a number")
        .min(0)
        .label("Delay"),
    trigger_event: yup
        .string()
        .when("trigger_on", {
            is: "event",
            then: schema => schema.required(),
        })
        .label("Event"),
    trigger_target: yup.string().label("Section"),
    frequency: yup.string().required().label("Frequency"),
    starts_at: yup.string().nullable(),
    ends_at: yup.string().nullable(),
});

const settingsFields = [
    {
        label: "Name",
        name: "name",
        component: inputComponents.TextField,
        required: true,
        info: "Only admins see this.",
    },
    {
        label: "Status",
        name: "status",
        component: inputComponents.Select,
        required: true,
        options: [
            { label: "Draft", value: "draft" },
            { label: "Active", value: "active" },
            { label: "Paused", value: "paused" },
            { label: "Archived", value: "archived" },
        ],
    },
    {
        label: "Starts",
        name: "starts_at",
        component: inputComponents.DatePicker,
    },
    {
        label: "Ends",
        name: "ends_at",
        component: inputComponents.DatePicker,
    },
];

const targetingFields = (
    audience: string,
    trigger: string,
    userOptions: { value: ValueType; label: string }[],
    sectionOptions: OptionsType[],
    events: EventDefinition[]
) => [
    {
        label: "Pages",
        name: "paths",
        component: inputComponents.Autocomplete,
        options: [],
        canCreate: true,
        multiple: true,
        required: true,
        info: "Paths to show the prompt on. Use `*` for one segment and `**` for any, e.g. `/en/account/team/*/datasets/create`",
    },
    {
        label: "Audience",
        name: "audience",
        component: inputComponents.Select,
        required: true,
        options: [
            { label: "Everyone", value: "all" },
            { label: "Signed-in users", value: "logged_in" },
            { label: "Signed-out visitors", value: "logged_out" },
            { label: "Specific users", value: "user_ids" },
        ],
    },
    ...(audience === "user_ids"
        ? [
              {
                  label: "Users",
                  name: "user_ids",
                  component: inputComponents.Autocomplete,
                  icon: SearchRoundedIcon,
                  noOptionsText: "No users found",
                  options: userOptions,
                  getChipLabel: (
                      options: { value: ValueType; label: string }[],
                      value: ValueType | { value: ValueType }
                  ) =>
                      options.find(
                          option =>
                              option.value ===
                              (typeof value === "object" ? value.value : value)
                      )?.label,
                  multiple: true,
                  required: true,
              },
          ]
        : []),
    ...(audience !== "user_ids"
        ? [
              {
                  label: "Percentage of audience",
                  name: "percentage",
                  component: inputComponents.TextField,
                  type: "number",
                  required: true,
                  info: "Each person is assigned once and keeps the same answer.",
              },
          ]
        : []),
    {
        label: "Show",
        name: "trigger_on",
        component: inputComponents.Select,
        required: true,
        ...(trigger === "exitIntent" && { info: exitIntentInfo }),
        options: [
            { label: "When the page loads", value: "load" },
            { label: "After a delay", value: "delay" },
            {
                label: "When they are about to leave (desktop only)",
                value: "exitIntent",
            },
            ...(events.length
                ? [
                      {
                          label: "When something happens on the page",
                          value: "event",
                      },
                  ]
                : []),
        ],
    },
    ...(trigger === "delay"
        ? [
              {
                  label: "Delay (seconds)",
                  name: "delay_seconds",
                  component: inputComponents.TextField,
                  type: "number",
              },
          ]
        : []),
    ...(trigger === "event"
        ? [
              {
                  label: "Event",
                  name: TRIGGER_EVENT_FIELD,
                  component: inputComponents.Select,
                  required: true,
                  info: eventInfo,
                  options: events.map(({ value, label }) => ({
                      value,
                      label,
                  })),
              },
              {
                  label: "Section",
                  name: TRIGGER_TARGET_FIELD,
                  ...(sectionOptions.length
                      ? {
                            component: inputComponents.Select,
                            displayEmpty: true,
                            options: [
                                { label: "Any section", value: "" },
                                ...sectionOptions,
                            ],
                            info: "Brackets name the schemas that have a section, when not all do.",
                        }
                      : {
                            component: inputComponents.TextField,
                            info: "A form section's schema name, e.g. `enrichmentAndLinkage`, or a page section's heading in its Bookmarks. Leave empty for any section.",
                        }),
              },
          ]
        : []),
    {
        label: "Frequency",
        name: "frequency",
        component: inputComponents.Select,
        required: true,
        options: [
            { label: "Until answered", value: "untilAnswered" },
            { label: "Once only", value: "once" },
            { label: "Every visit", value: "always" },
        ],
    },
];

const toFormValues = (experiment: AdminExperiment): ExperimentFormValues => ({
    name: experiment.name,
    definition: experiment.definition,
    status: experiment.status,
    paths: experiment.targeting.paths,
    audience: experiment.targeting.audience,
    user_ids: experiment.targeting.user_ids ?? [],
    percentage: experiment.targeting.percentage,
    trigger_on: experiment.trigger.on,
    delay_seconds: experiment.trigger.delaySeconds ?? 0,
    trigger_event: experiment.trigger.event ?? ExperimentEvent.SECTION_ENTER,
    trigger_target: experiment.trigger.target ?? "",
    frequency: experiment.trigger.frequency,
    starts_at: experiment.starts_at,
    ends_at: experiment.ends_at,
});

const toPayload = (values: ExperimentFormValues): ExperimentPayload => ({
    name: values.name,
    status: values.status,
    definition: values.definition,
    targeting: {
        paths: values.paths,
        audience: values.audience,
        ...(values.audience === "user_ids" && {
            user_ids: values.user_ids.map(Number),
        }),
        percentage:
            values.audience === "user_ids" ? 100 : Number(values.percentage),
    },
    trigger: {
        on: values.trigger_on,
        ...(values.trigger_on === "delay" && {
            delaySeconds: Number(values.delay_seconds),
        }),
        ...(values.trigger_on === "event" && {
            event: values.trigger_event,
            ...(values.trigger_target && { target: values.trigger_target }),
        }),
        frequency: values.frequency,
    },
    starts_at: values.starts_at
        ? formatDate(values.starts_at, "YYYY-MM-DD") ?? null
        : null,
    ends_at: values.ends_at
        ? formatDate(values.ends_at, "YYYY-MM-DD") ?? null
        : null,
});

export {
    defaultValues as experimentDefaultValues,
    validationSchema as experimentValidationSchema,
    settingsFields as experimentSettingsFields,
    targetingFields as experimentTargetingFields,
    EVENTS as experimentEvents,
    eventsFor as experimentEventsFor,
    toFormValues as experimentToFormValues,
    toPayload as experimentToPayload,
};
