import { Fragment, useState } from "react";
import { Button } from "@hdruk/ui";
import { tokens } from "@hdruk/ui/theme";
import { Box, Divider } from "@mui/material";
import Link from "@/components/Link";
import MenuDropdown from "@/components/MenuDropdown";
import { getNavItems } from "@/config/nav";
import { ExpandMoreIcon } from "@/consts/icons";
import { useFeatures } from "@/providers/FeatureProvider";

function DesktopNav() {
    const [anchorElement, setAnchorElement] = useState<null | HTMLElement>(
        null
    );
    const [menuItems, setMenuItems] = useState<
        { label: string; href: string }[]
    >([]);

    const handleOpenNav = (
        event: HTMLElement,
        subItems: { label: string; href: string }[]
    ) => {
        setMenuItems(subItems);
        setAnchorElement(event);
    };

    const { isAbpiBiobanksEnabled } = useFeatures();
    const navItems = getNavItems({ showAbpiBiobanks: isAbpiBiobanksEnabled });

    return (
        <Box
            sx={{
                display: "flex",
                alignItems: "center",
                textAlign: "center",
                ml: 4,
            }}
            component="nav"
            aria-label="HDR UK Gateway">
            {navItems.map(item => {
                if (item.divider) {
                    return (
                        <Fragment key={item.label}>
                            <Divider
                                orientation="vertical"
                                sx={{ bgcolor: "white", ml: 2, mr: 2 }}
                            />
                        </Fragment>
                    );
                }
                return item.subItems ? (
                    <Fragment key={item.label}>
                        <Button
                            variant="text"
                            disableRipple
                            key={item.label}
                            sx={{
                                color: tokens.text.primaryInverse,
                                "&:focus&.Mui-focusVisible": {
                                    outlineColor: `${tokens.background.default} !important`,
                                    borderRadius: 0,
                                    textDecoration: "underline",
                                    svg: {
                                        color: tokens.text.primaryInverse,
                                    },
                                },
                            }}
                            endIcon={
                                <ExpandMoreIcon
                                    sx={{ color: tokens.text.primaryInverse }}
                                />
                            }
                            onClick={(event: React.MouseEvent<HTMLElement>) =>
                                handleOpenNav(
                                    event.currentTarget,
                                    item.subItems
                                )
                            }>
                            {item.label}
                        </Button>
                    </Fragment>
                ) : (
                    <Button
                        sx={{
                            color: "white",
                            "&:focus&.Mui-focusVisible": {
                                outlineColor: tokens.background.default,
                                outlineOffset: "3px",
                                borderRadius: 0,
                                textDecoration: "underline",
                            },
                        }}
                        purpose="link"
                        component={Link}
                        key={item.label}
                        href={item.href}>
                        {item.label}
                    </Button>
                );
            })}
            <MenuDropdown
                menuItems={menuItems}
                anchorElement={anchorElement}
                handleClose={() => {
                    setMenuItems([]);
                    setAnchorElement(null);
                }}
            />
        </Box>
    );
}

export default DesktopNav;
