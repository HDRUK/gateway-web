import React from "react";
import DesktopNav from "@/modules/DesktopNav";
import { fireEvent, render, screen, waitFor } from "@/utils/testUtils";
import { FeatureProvider } from "@/providers/FeatureProvider";

describe("DesktopNav", () => {
    it("renders navigation items", async () => {
        render(<DesktopNav />);

        await waitFor(() => {
            expect(screen.getByText("Search")).toBeInTheDocument();
            expect(screen.getByText("Community")).toBeInTheDocument();
            expect(screen.getByText("News")).toBeInTheDocument();
            expect(screen.getByText("About")).toBeInTheDocument();
            expect(screen.getByText("Help")).toBeInTheDocument();
        });
    });
    it("On click of nav button, drop down should be visible", async () => {
        render(<DesktopNav />);
        await waitFor(() => {
            fireEvent.click(screen.getByText("Search"));
            expect(
                screen.getByText("Datasets & BioSamples")
            ).toBeInTheDocument();
        });
    });

    // ABPI survey data is embargoed until 2027-01-11; the link follows the
    // RenderSchemaABPI flag, like the homepage tile and the page itself.
    it("hides ABPI cohorts and biobanks directory from the Search menu while its flag is off", async () => {
        render(<DesktopNav />);
        fireEvent.click(screen.getByText("Search"));

        expect(
            await screen.findByText("Datasets & BioSamples")
        ).toBeInTheDocument();
        expect(screen.queryByText("ABPI cohorts and biobanks directory")).not.toBeInTheDocument();
    });

    it("links ABPI cohorts and biobanks directory from the Search menu when its flag is on", async () => {
        render(
            <FeatureProvider feature={{ isAbpiBiobanksEnabled: true }}>
                <DesktopNav />
            </FeatureProvider>
        );
        fireEvent.click(screen.getByText("Search"));

        expect(
            await screen.findByRole("menuitem", { name: "ABPI cohorts and biobanks directory" })
        ).toHaveAttribute("href", "/abpi-biobanks");
    });
});
