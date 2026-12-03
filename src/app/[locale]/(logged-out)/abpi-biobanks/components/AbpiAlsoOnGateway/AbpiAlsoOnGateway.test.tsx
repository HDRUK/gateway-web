import { render, screen } from "@/utils/testUtils";
import AbpiAlsoOnGateway from "./AbpiAlsoOnGateway";

describe("AbpiAlsoOnGateway", () => {
    it("links to the Gateway dataset the entry is also on", () => {
        render(
            <AbpiAlsoOnGateway
                links={[{ id: 23, title: "Example Linked Dataset" }]}
            />
        );

        const link = screen.getByRole("link", {
            name: "Also on the Gateway: Example Linked Dataset",
        });
        expect(link).toHaveAttribute("href", "/dataset/23");
        expect(link).toHaveTextContent("Also on the Gateway");
    });

    it("still links when the stored link has no title", () => {
        render(<AbpiAlsoOnGateway links={[{ id: 24, title: null }]} />);

        expect(
            screen.getByRole("link", { name: "Also on the Gateway" })
        ).toHaveAttribute("href", "/dataset/24");
    });

    it("renders nothing without links", () => {
        const { container } = render(<AbpiAlsoOnGateway links={[]} />);

        expect(container).toBeEmptyDOMElement();
    });
});
