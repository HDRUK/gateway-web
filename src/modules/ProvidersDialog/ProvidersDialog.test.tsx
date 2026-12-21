import userEvent from "@testing-library/user-event";
import mockRouter from "next-router-mock";
import ProvidersDialog from "@/modules/ProvidersDialog";
import { CUSTOMER_PORTAL_REPORT_BUG_URL } from "@/config/hrefs";
import { render, screen, waitFor } from "@/utils/testUtils";
import { FeatureProvider } from "@/providers/FeatureProvider";

jest.mock("@/hooks/useAuth", () => ({
    __esModule: true,
    default: () => ({ isLoggedIn: true }),
}));

describe("ProvidersDialog", () => {
    it("should render component title", async () => {
        render(<ProvidersDialog />);

        await waitFor(() => {
            expect(
                screen.getByText("Sign in or create an account")
            ).toBeInTheDocument();
        });
    });
    it("should render azure link", async () => {
        render(<ProvidersDialog />);
        const azureButton = screen.getByText("Sign in with Azure", {
            exact: false,
        });
        expect(azureButton).toBeInTheDocument();
        userEvent.click(azureButton);
        await waitFor(() => {
            expect(mockRouter.route).toContain("azure");
        });
    });
    it("should render google link", async () => {
        render(<ProvidersDialog />);
        const googleButton = screen.getByText("Sign in with Google", {
            exact: false,
        });
        expect(googleButton).toBeInTheDocument();
        userEvent.click(googleButton);
        await waitFor(() => {
            expect(mockRouter.route).toContain("google");
        });
    });
    it("should render linkedIn link", async () => {
        render(<ProvidersDialog />);
        const linkedInButton = screen.getByText("Sign in with LinkedIn", {
            exact: false,
        });
        expect(linkedInButton).toBeInTheDocument();
        userEvent.click(linkedInButton);
        await waitFor(() => {
            expect(mockRouter.route).toContain("linkedin");
        });
    });
    it("should link to the helpdesk for sign-in problems", async () => {
        render(<ProvidersDialog />);

        expect(
            (await screen.findByText("Contact us")).closest("a")
        ).toHaveAttribute("href", CUSTOMER_PORTAL_REPORT_BUG_URL);
    });
    it("should still link to the helpdesk when sign in is unavailable", async () => {
        render(
            <FeatureProvider feature={{ isLoginDisabled: true }}>
                <ProvidersDialog />
            </FeatureProvider>
        );

        expect(
            await screen.findByText("Sign in is temporarily unavailable", {
                exact: false,
            })
        ).toBeInTheDocument();
        expect(
            (await screen.findByText("Contact us")).closest("a")
        ).toHaveAttribute("href", CUSTOMER_PORTAL_REPORT_BUG_URL);
    });
});
