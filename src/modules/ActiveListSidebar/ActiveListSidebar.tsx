"use client";

import { useCallback, useState, useEffect } from "react";
import { Button } from "@hdruk/ui";
import {
    Menu,
    MenuItem,
    SxProps,
    Theme,
    useMediaQuery,
    useTheme,
} from "@mui/material";
import { toNumber } from "lodash";
import { useTranslations } from "next-intl";
import { usePathname, useSearchParams } from "next/navigation";
import ActiveList from "@/components/ActiveList";
import Box from "@/components/Box";
import useSectionViewEvents, {
    sectionAnchorId,
} from "@/hooks/useSectionViewEvents";
import { ChevronThinIcon } from "@/consts/icons";
import {
    ActiveLinkWrapper,
    BookmarkText,
    Wrapper,
} from "./ActiveListSidebar.styles";

const TRANSLATION_PATH = "modules.ActiveListSidebar";
const MOBILE_SCROLL_OFFSET = 60;

const ActiveListSidebar = ({
    items,
    disableSticky,
    sx,
}: {
    items: {
        label: string;
        /**
         * The id of the element to scroll to. Without one the item scrolls to
         * the positional `#anchor{n}` wrapper the production dataset page uses.
         */
        anchorId?: string;
    }[];
    disableSticky?: boolean;
    sx?: SxProps<Theme>;
}) => {
    const t = useTranslations(TRANSLATION_PATH);

    const [activeItem, setActiveItem] = useState(0);
    const viewAfterJump = useSectionViewEvents(items);

    const searchParams = useSearchParams();
    const isDatasetPage = usePathname()?.includes("dataset");

    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.only("xs"));

    const [anchorEl, setAnchorEl] = useState(null);
    const handleClick = e => {
        setAnchorEl(e.currentTarget);
    };
    const handleClose = () => {
        setAnchorEl(null);
    };

    useEffect(() => {
        if (!searchParams) {
            return;
        }

        if (isDatasetPage) {
            const sectionInView = searchParams.get("section");
            if (sectionInView) {
                setActiveItem(toNumber(sectionInView));
            }
        }
    }, [searchParams]);

    const handleScroll = useCallback(
        (id: number) => {
            const anchorId = sectionAnchorId(items, id);
            const section = document.getElementById(anchorId);
            const heading = section?.querySelector<HTMLElement>("h2");

            if (section) {
                viewAfterJump(items[id - 1].label);
                if (isMobile) {
                    const rect = section.getBoundingClientRect();
                    const desiredScroll =
                        window.pageYOffset + rect.top - MOBILE_SCROLL_OFFSET;

                    window.scrollTo({ top: desiredScroll, behavior: "smooth" });
                } else {
                    section.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                    });
                }

                heading?.focus({ preventScroll: true });
                setActiveItem(id);

                if (!isDatasetPage) {
                    setTimeout(() => setActiveItem(0), 200);
                }
            }
        },
        [isDatasetPage, isMobile, items, viewAfterJump]
    );

    return (
        <>
            {!isMobile && (
                <Wrapper
                    disableSticky={disableSticky}
                    sx={{
                        gridColumn: { sm: "span 1", md: "span 1" },
                        ...sx,
                    }}>
                    <BookmarkText>{t("bookmarks")}</BookmarkText>
                    <ActiveLinkWrapper>
                        <ActiveList
                            items={items}
                            handleClick={handleScroll}
                            activeItem={activeItem}
                        />
                    </ActiveLinkWrapper>
                </Wrapper>
            )}
            {isMobile && (
                <Wrapper sx={sx}>
                    <Box
                        sx={{
                            width: "100%",
                            p: 0,
                            boxShadow: theme.customShadows.subtle,
                            borderTop: "1px solid rgba(238, 238, 238, 1)",
                        }}>
                        <Button
                            aria-controls="bookmark-menu"
                            aria-haspopup="true"
                            onClick={handleClick}
                            aria-label="Open to select bookmark"
                            title="Open to select bookmark"
                            color="secondary"
                            sx={{
                                backgroundColor: "white",
                                fontSize: "15px",
                                fontWeight: 600,
                                width: "100%",
                                display: "flex",
                                justifyContent: "flex-start",
                                color: theme.palette.text.primary,
                                px: 2,
                                py: 2,
                                "&:hover": {
                                    backgroundColor: theme.palette.grey[100],
                                },
                            }}
                            variant="text"
                            endIcon={<ChevronThinIcon />}>
                            {t("bookmarks")}
                        </Button>
                        <Menu
                            id="bookmark-menu"
                            anchorEl={anchorEl}
                            keepMounted
                            open={Boolean(anchorEl)}
                            onClose={handleClose}
                            slotProps={{
                                paper: {
                                    sx: {
                                        left: "0 !important",
                                        m: 0,
                                        width: "100%",
                                        maxWidth: "100%",
                                        "& .MuiMenu-list": {
                                            p: 0,
                                        },
                                    },
                                },
                            }}>
                            {items.map((item, index) => {
                                return (
                                    <MenuItem
                                        onClick={() => {
                                            handleScroll(index + 1);
                                            handleClose();
                                        }}
                                        key={item.label}
                                        value={item.label}
                                        sx={{ fontSize: "15px" }}>
                                        {item.label}
                                    </MenuItem>
                                );
                            })}
                        </Menu>
                    </Box>
                </Wrapper>
            )}
        </>
    );
};

export default ActiveListSidebar;
