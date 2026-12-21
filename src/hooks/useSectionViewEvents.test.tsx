import {
    intersectionMockInstance,
    mockIsIntersecting,
} from "react-intersection-observer/test-utils";
import { emitExperimentEvent } from "@hdruk/experiments";
import useSectionViewEvents from "@/hooks/useSectionViewEvents";
import { act, renderHook } from "@/utils/testUtils";

jest.mock("@hdruk/experiments", () => ({ emitExperimentEvent: jest.fn() }));

describe("useSectionViewEvents", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it("reports a section by its bookmark label when it scrolls into view, then stops watching it", () => {
        document.body.innerHTML =
            '<section id="anchor1"></section><section id="coverage"></section>';
        const coverage = document.getElementById("coverage") as Element;

        renderHook(() =>
            useSectionViewEvents([
                { label: "Summary" },
                { label: "Coverage", anchorId: "coverage" },
            ])
        );
        const observer = intersectionMockInstance(coverage);
        mockIsIntersecting(coverage, true);

        expect(jest.mocked(emitExperimentEvent).mock.calls).toEqual([
            ["section.view", "Coverage"],
        ]);
        expect(observer.unobserve).toHaveBeenCalledWith(coverage);
    });

    it("reports a bookmarked section once the jump to it settles, not the sections it passes", () => {
        jest.useFakeTimers();
        document.body.innerHTML =
            '<section id="details"></section><section id="coverage"></section>';
        const details = document.getElementById("details") as Element;
        const coverage = document.getElementById("coverage") as Element;

        const { result } = renderHook(() =>
            useSectionViewEvents([
                { label: "Details", anchorId: "details" },
                { label: "Coverage", anchorId: "coverage" },
            ])
        );
        act(() => {
            result.current("Coverage");
        });
        mockIsIntersecting(details, true);
        mockIsIntersecting(coverage, true);

        expect(emitExperimentEvent).not.toHaveBeenCalled();

        act(() => {
            jest.advanceTimersByTime(1000);
        });

        expect(jest.mocked(emitExperimentEvent).mock.calls).toEqual([
            ["section.view", "Coverage"],
        ]);
    });
});
