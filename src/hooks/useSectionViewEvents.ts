import { useCallback, useEffect, useRef } from "react";
import { emitExperimentEvent } from "@hdruk/experiments";
import { debounce } from "lodash";
import { ExperimentEvent } from "@/consts/experiments";

interface SectionItem {
    label: string;
    anchorId?: string;
}

const SCROLL_SETTLE_MS = 150;

export const sectionAnchorId = (items: SectionItem[], position: number) =>
    items[position - 1]?.anchorId ?? `anchor${position}`;

const useSectionViewEvents = (items: SectionItem[]) => {
    const seen = useRef(new Set<string>());
    const jumpTarget = useRef<string | null>(null);

    const view = useCallback((label: string) => {
        if (seen.current.has(label)) {
            return;
        }
        seen.current.add(label);
        emitExperimentEvent(ExperimentEvent.SECTION_VIEW, label);
    }, []);

    useEffect(() => {
        if (typeof IntersectionObserver === "undefined") {
            return undefined;
        }

        const labels = new Map<Element, string>();
        items.forEach(({ label }, index) => {
            const anchor = document.getElementById(
                sectionAnchorId(items, index + 1)
            );
            if (anchor && !seen.current.has(label)) {
                labels.set(anchor, label);
            }
        });

        const observer = new IntersectionObserver(
            entries => {
                if (jumpTarget.current !== null) {
                    return;
                }
                entries
                    .filter(({ isIntersecting }) => isIntersecting)
                    .forEach(({ target }) => {
                        observer.unobserve(target);
                        view(labels.get(target) as string);
                    });
            },
            { rootMargin: "0px 0px -50% 0px" }
        );
        labels.forEach((_, anchor) => observer.observe(anchor));

        return () => observer.disconnect();
    }, [items, view]);

    return useCallback(
        (label: string) => {
            const isJumping = jumpTarget.current !== null;
            jumpTarget.current = label;
            if (isJumping) {
                return;
            }

            const controller = new AbortController();
            const settle = debounce(() => {
                const target = jumpTarget.current as string;
                controller.abort();
                jumpTarget.current = null;
                view(target);
            }, SCROLL_SETTLE_MS);
            document.addEventListener("scroll", settle, {
                capture: true,
                passive: true,
                signal: controller.signal,
            });
            settle();
        },
        [view]
    );
};

export default useSectionViewEvents;
