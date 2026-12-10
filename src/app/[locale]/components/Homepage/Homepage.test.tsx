import { PageTemplateHome } from "@/interfaces/Cms";
import { render, screen } from "@/utils/testUtils";
import Homepage from "./Homepage";

jest.mock("@/components/LogoSlider", () => () => null);
jest.mock("@/components/CohortDiscoveryInfo/HTMLVideoEmbed", () => () => null);
jest.mock("../NewsSection", () => () => null);
jest.mock("../NewsletterSignup", () => () => null);

const cmsContent = {
    page: {
        template: {
            meetTheTeam: {
                sectionName: "Meet the team",
                title: "Example team",
                intro: "Example intro",
                image: { node: { sourceUrl: "/team.png", altText: "Team" } },
            },
            homeFields: {
                affiliateLink: { url: "https://example.org", title: "Example" },
                gatewayVideo: "",
                gatewayVideoHeader: "",
                logos: [],
                newsHeader: "News",
                newsletterSignupHeader: "",
                newsletterSignupDescription: "",
            },
        },
    },
    posts: { edges: [] },
} as unknown as PageTemplateHome;

describe("Homepage", () => {
    // ABPI survey data is embargoed until 2027-01-11; the tile follows the
    // RenderSchemaABPI flag so it can't appear before the data does.
    it("hides the ABPI cohorts and biobanks directory tile while its flag is off", () => {
        render(<Homepage cmsContent={cmsContent} />);

        expect(screen.queryByText("ABPI cohorts and biobanks directory")).not.toBeInTheDocument();
        expect(
            screen.getByRole("link", { name: /Publications/ })
        ).toBeInTheDocument();
    });

    it("links the ABPI cohorts and biobanks directory tile to its page when the flag is on", () => {
        render(<Homepage cmsContent={cmsContent} showAbpiBiobanks />);

        expect(
            screen.getByRole("link", { name: /ABPI cohorts and biobanks directory/ })
        ).toHaveAttribute("href", "/abpi-biobanks");
    });
});
