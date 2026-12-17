import userEvent from "@testing-library/user-event";
import useGet from "@/hooks/useGet";
import usePost from "@/hooks/usePost";
import usePut from "@/hooks/usePut";
import apis from "@/config/apis";
import { render, screen } from "@/utils/testUtils";
import { getDatasetFormSectionsAction } from "@/app/actions/getDatasetFormSectionsAction";
import { generateExperiment } from "@/mocks/data/experiments";
import ExperimentForm from "./ExperimentForm";

jest.mock("@/hooks/useGet");
jest.mock("@/app/actions/getDatasetFormSectionsAction", () => ({
    getDatasetFormSectionsAction: jest.fn(),
}));
jest.mock("@/hooks/usePost");
jest.mock("@/hooks/usePut");

const mockGet = (experiment: object, users: object[] = []) =>
    (useGet as jest.Mock).mockImplementation((url: string) => ({
        data: url.startsWith(apis.usersV1Url) ? users : experiment,
        isLoading: false,
        mutate: jest.fn(),
    }));

describe("ExperimentForm", () => {
    beforeEach(() => {
        jest.clearAllMocks();

        (usePost as jest.Mock).mockReturnValue(jest.fn());
        (usePut as jest.Mock).mockReturnValue(jest.fn());
    });

    it("populates the form with the existing experiment when editing", async () => {
        mockGet(generateExperiment({ id: 3, name: "Onboarding layout" }));

        render(
            <ExperimentForm
                experimentId={3}
                onDone={jest.fn()}
                onCancel={jest.fn()}
            />
        );

        expect(
            await screen.findByDisplayValue("Onboarding layout")
        ).toBeInTheDocument();
        expect(screen.getByText("/en/search")).toBeInTheDocument();
    });

    it("shows targeted users by name rather than ID", async () => {
        mockGet(
            generateExperiment({
                id: 3,
                targeting: {
                    paths: ["/en/search"],
                    audience: "user_ids",
                    user_ids: [5],
                    percentage: 100,
                },
            }),
            [{ id: 5, name: "Jane Doe", email: "j***@example.com" }]
        );

        render(
            <ExperimentForm
                experimentId={3}
                onDone={jest.fn()}
                onCancel={jest.fn()}
            />
        );

        expect(
            await screen.findByText("Jane Doe (j***@example.com)")
        ).toBeInTheDocument();
    });

    it("offers the dataset form's sections for an event on the dataset form", async () => {
        (getDatasetFormSectionsAction as jest.Mock).mockResolvedValue([
            { value: "summary", label: "Summary" },
            { value: "linkage", label: "Linkage (PRUK)" },
        ]);
        mockGet(
            generateExperiment({
                id: 3,
                targeting: {
                    paths: ["/en/account/team/*/datasets/create"],
                    audience: "all",
                    percentage: 100,
                },
                trigger: {
                    on: "event",
                    event: "section.enter",
                    frequency: "once",
                },
            })
        );

        const user = userEvent.setup();
        render(
            <ExperimentForm
                experimentId={3}
                onDone={jest.fn()}
                onCancel={jest.fn()}
            />
        );

        await user.click(
            await screen.findByRole("combobox", { name: /Section/ })
        );

        expect(
            await screen.findByRole("option", { name: "Summary" })
        ).toBeInTheDocument();
        expect(
            screen.getByRole("option", { name: "Linkage (PRUK)" })
        ).toBeInTheDocument();
    });

    it("offers only the scroll event and the dataset page's sections on the dataset page", async () => {
        mockGet(
            generateExperiment({
                id: 3,
                targeting: {
                    paths: ["/en/dataset/*"],
                    audience: "all",
                    percentage: 100,
                },
                trigger: {
                    on: "event",
                    event: "section.view",
                    frequency: "once",
                },
            })
        );

        const user = userEvent.setup();
        render(
            <ExperimentForm
                experimentId={3}
                onDone={jest.fn()}
                onCancel={jest.fn()}
            />
        );

        await user.click(
            await screen.findByRole("combobox", { name: /Event/ })
        );

        expect(
            await screen.findByRole("option", {
                name: "They scroll to a page section",
            })
        ).toBeInTheDocument();
        expect(
            screen.queryByRole("option", { name: "They open a form section" })
        ).not.toBeInTheDocument();

        await user.keyboard("{Escape}");
        await user.click(screen.getByRole("combobox", { name: /Section/ }));

        expect(
            await screen.findByRole("option", { name: "Structural Metadata" })
        ).toBeInTheDocument();
        expect(
            screen.getByRole("option", { name: "Demographics" })
        ).toBeInTheDocument();
        expect(getDatasetFormSectionsAction).not.toHaveBeenCalled();
    });

    it("hides the event trigger on pages that report no events", async () => {
        mockGet(generateExperiment({ id: 3 }));

        const user = userEvent.setup();
        render(
            <ExperimentForm
                experimentId={3}
                onDone={jest.fn()}
                onCancel={jest.fn()}
            />
        );

        await user.click(await screen.findByRole("combobox", { name: /Show/ }));

        expect(
            await screen.findByRole("option", { name: "When the page loads" })
        ).toBeInTheDocument();
        expect(
            screen.queryByRole("option", {
                name: "When something happens on the page",
            })
        ).not.toBeInTheDocument();
    });
});
