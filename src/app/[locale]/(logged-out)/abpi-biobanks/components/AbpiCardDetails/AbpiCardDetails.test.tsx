import { render, screen } from "@/utils/testUtils";
import AbpiCardDetails from "./AbpiCardDetails";

describe("AbpiCardDetails", () => {
    it("shows the survey's size and sample types", () => {
        render(
            <AbpiCardDetails
                abpi={{
                    size: "~12,000 participants",
                    sampleTypes: "Serum; plasma",
                }}
            />
        );

        expect(
            screen.getByText("Population size: ~12,000 participants")
        ).toBeInTheDocument();
        expect(
            screen.getByText("BioSamples: Serum; plasma")
        ).toBeInTheDocument();
    });

    it("leaves out an answer the survey doesn't give", () => {
        render(<AbpiCardDetails abpi={{ size: "~500 participants" }} />);

        expect(screen.queryByText(/BioSamples/)).not.toBeInTheDocument();
    });

    it("renders nothing without survey facts", () => {
        const { container } = render(<AbpiCardDetails abpi={null} />);

        expect(container).toBeEmptyDOMElement();
    });
});
