import { useEffect, useRef } from "react";
import { emitExperimentEvent } from "@hdruk/experiments";
import { ExperimentEvent } from "@/consts/experiments";

const useSectionEvents = (section: string) => {
    const previous = useRef<string>();

    useEffect(() => {
        if (previous.current === section) {
            return;
        }
        if (previous.current) {
            emitExperimentEvent(
                ExperimentEvent.SECTION_LEAVE,
                previous.current
            );
        }
        emitExperimentEvent(ExperimentEvent.SECTION_ENTER, section);
        previous.current = section;
    }, [section]);
};

export default useSectionEvents;
