import { StrictMode } from "react";
import { emitExperimentEvent } from "@hdruk/experiments";
import useSectionEvents from "@/hooks/useSectionEvents";
import { renderHook } from "@/utils/testUtils";

jest.mock("@hdruk/experiments", () => ({ emitExperimentEvent: jest.fn() }));

describe("useSectionEvents", () => {
    it("leaves the last section before entering the next, once each", () => {
        const { rerender, unmount } = renderHook(
            ({ section }) => useSectionEvents(section),
            { initialProps: { section: "intro" }, wrapper: StrictMode }
        );
        rerender({ section: "summary" });
        unmount();

        expect(jest.mocked(emitExperimentEvent).mock.calls).toEqual([
            ["section.enter", "intro"],
            ["section.leave", "intro"],
            ["section.enter", "summary"],
        ]);
    });
});
