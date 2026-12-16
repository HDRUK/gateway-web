/**
 * An entry's title for the directory: its full name, then its acronym in
 * brackets ("Pancreatic Cancer Research Fund Tissue Bank (PCRFTB)"). The
 * acronym is left off when there isn't one, when it is the name, or when the
 * name already ends with it; with no name, the acronym is all there is.
 */
export const abpiTitle = (name?: string | null, acronym?: string | null) => {
    const full = name?.trim() ?? "";
    const short = acronym?.trim() ?? "";

    if (!full) return short;
    if (
        !short ||
        full.toLowerCase() === short.toLowerCase() ||
        full.endsWith(`(${short})`)
    ) {
        return full;
    }

    return `${full} (${short})`;
};
