"use client";

import { useMemo } from "react";
import { Button } from "@hdruk/ui";
import { tokens } from "@hdruk/ui/theme";
import ArrowForwardIosIcon from "@mui/icons-material/ArrowForwardIos";
import { Typography, useMediaQuery } from "@mui/material";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { PageTemplateHome } from "@/interfaces/Cms";
import { SearchCategory } from "@/interfaces/Search";
import Box from "@/components/Box";
import HTMLVideoEmbed from "@/components/CohortDiscoveryInfo/HTMLVideoEmbed";
import Container from "@/components/Container";
import GradientBoxes from "@/components/GradientBoxes";
import LogoSlider from "@/components/LogoSlider";
import TitleWithBg from "@/components/TitleWithBg";
import { StaticImages } from "@/config/images";
import theme, { colors } from "@/config/theme";
import { ArrowForward } from "@/consts/icons";
import { RouteName } from "@/consts/routeName";
import InfoHoverPanel from "@/app/[locale]/components/InfoHoverPanel";
import NewsSection from "../NewsSection";
import NewsletterSignup from "../NewsletterSignup";
import { TeamContent, TeamImage, TeamWrapper } from "./Homepage.styles";

const services = [
    {
        id: SearchCategory.DATASETS,
        image: StaticImages.LANDING_PAGE.datasets,
        href: `/search?type=${SearchCategory.DATASETS}`,
    },
    {
        id: SearchCategory.DATA_USE,
        image: StaticImages.LANDING_PAGE.data_uses,
        href: `/search?type=${SearchCategory.DATA_USE}`,
    },
    {
        id: "feasibility",
        image: StaticImages.LANDING_PAGE.cohort_discovery,
        href: "/about/cohort-discovery",
    },
    {
        id: SearchCategory.TOOLS,
        image: StaticImages.LANDING_PAGE.analysis_scripts_software,
        href: `/search?type=${SearchCategory.TOOLS}`,
    },
    {
        id: SearchCategory.PUBLICATIONS,
        image: StaticImages.LANDING_PAGE.publications,
        href: `/search?type=${SearchCategory.PUBLICATIONS}`,
    },
    {
        id: "dataCustodians",
        image: StaticImages.LANDING_PAGE.data_custodians,
        href: `/search?type=${SearchCategory.DATA_CUSTODIANS}`,
    },
    {
        id: "dataCustodianNetworks",
        image: StaticImages.LANDING_PAGE.data_custodian_network,
        href: `/search?type=${SearchCategory.COLLECTIONS}`,
    },
    {
        id: SearchCategory.COLLECTIONS,
        image: StaticImages.LANDING_PAGE.collections,
        href: `/search?type=${SearchCategory.COLLECTIONS}`,
    },
    {
        id: "dar",
        image: StaticImages.LANDING_PAGE.dar,
        href: "/account/profile/data-access-requests/applications",
        loggedIn: true,
    },
    // {
    //     id: "diseaseAtlas",
    //     image: "/images/homepage/welcome-image.jpg",
    //     href: "https://www.hdruk.ac.uk/research/research-data-infrastructure/disease-atlas/",
    // },
];

// Shown only while the RenderSchemaABPI flag is on.
const abpiBiobanksService = {
    id: "abpiBiobanks",
    image: StaticImages.LANDING_PAGE.datasets,
    href: "/abpi-biobanks",
};

const connectedResources = [
    {
        id: "courses",
        image: StaticImages.LANDING_PAGE.courses,
        href: "https://hdruklearn.org/",
        externalUrl: true,
    },
    {
        id: "phenotypes",
        image: StaticImages.LANDING_PAGE.phenotypes,
        href: "https://phenotypes.healthdatagateway.org/",
        externalUrl: true,
    },
    {
        id: "omics",
        image: StaticImages.LANDING_PAGE.omics_pred,
        href: "https://www.omicspred.org/",
        externalUrl: true,
    },
    {
        id: "pgs_catalog",
        image: StaticImages.LANDING_PAGE.pgs_catalog,
        href: "https://www.pgscatalog.org/",
        externalUrl: true,
    },
];

interface HomePageProps {
    cmsContent: PageTemplateHome;
    showAbpiBiobanks?: boolean;
}

const HomePage = ({
    cmsContent: { page, posts },
    showAbpiBiobanks = false,
}: HomePageProps) => {
    const t = useTranslations("pages.home");
    const isTouchDevice = useMediaQuery("(hover: none)");

    const {
        meetTheTeam,
        homeFields: {
            affiliateLink,
            gatewayVideo,
            gatewayVideoHeader,
            logos,
            newsHeader,
            newsletterSignupHeader,
            newsletterSignupDescription,
        },
    } = page.template;

    const logosFormatted = useMemo(
        () =>
            logos.map(logo => ({
                websiteUrl: logo.websiteAddress,
                imageSrc: logo.imageLocation.node.mediaItemUrl,
                alt: logo.organisationCharity,
            })),
        [logos]
    );

    const visibleServices = showAbpiBiobanks
        ? [...services, abpiBiobanksService]
        : services;

    const responsiveServices = isTouchDevice
        ? visibleServices.map(service => ({
              ...service,
              text: t("touchDevice"),
          }))
        : visibleServices;

    const responsiveServicesConnected = isTouchDevice
        ? connectedResources.map(service => ({
              ...service,
              text: t("touchDevice"),
          }))
        : connectedResources;

    const items = [
        {
            title: t("helpLinks.item1.title"),
            text: t("helpLinks.item1.text"),
            href: RouteName.SUPPORT,
            externalUrl: false,
        },
        {
            title: t("helpLinks.item2.title"),
            text: t("helpLinks.item2.text"),
            href: "/community/open-source-development",
            externalUrl: true,
        },
    ];

    return (
        <>
            <Box
                sx={{
                    p: 0,
                    background: {
                        sm: `linear-gradient(170deg, transparent 53%, ${colors.darkGreen50} calc(53% + 1px))`,
                    },
                }}>
                <Box>
                    <Container>
                        <InfoHoverPanel
                            items={responsiveServices}
                            itemsResources={responsiveServicesConnected}
                            defaultImageSrc={
                                StaticImages.LANDING_PAGE.welcome_image
                            }
                        />
                    </Container>
                </Box>
                <Box
                    sx={{
                        background: { xs: colors.darkGreen50, sm: "none" },
                    }}>
                    <Container>
                        <GradientBoxes items={items} maxWidth={420} />
                    </Container>
                </Box>
            </Box>
            <Box
                sx={{
                    background: "#fff",
                }}>
                <Container sx={{ textAlign: "center" }}>
                    <TitleWithBg
                        variant="h3"
                        component="h2"
                        mb={2}
                        title={gatewayVideoHeader}
                        bgcolor="transparent"
                        color={tokens.brand.secondary}
                        fontWeight="600"
                    />
                </Container>
            </Box>
            <Box
                sx={{
                    background: `linear-gradient(9deg, ${colors.darkGreen50} 60%, #fff calc(60% + 1px))`,
                }}>
                <Container
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        flexDirection: "column",
                    }}>
                    <HTMLVideoEmbed content={gatewayVideo} />
                </Container>
            </Box>
            <Box
                sx={{
                    background: colors.darkGreen50,
                }}
                textAlign="center">
                <Container>
                    <Box sx={{ position: "relative", mb: 2 }}>
                        <TitleWithBg
                            variant="h3"
                            component="h2"
                            title={newsHeader}
                            bgcolor="transparent"
                            color={tokens.brand.secondary}
                            fontWeight="600"
                        />
                        <Box
                            sx={{
                                position: "absolute",
                                right: 0,
                                top: "50%",
                                transform: "translateY(-50%)",
                                [theme.breakpoints.down("sm")]: {
                                    position: "static",
                                    transform: "none",
                                },
                            }}>
                            <Button
                                variant="text"
                                component={Link}
                                endIcon={<ArrowForwardIosIcon />}
                                href={RouteName.NEWS_EVENTS}>
                                {t("newsEvents.seeAllLink")}
                            </Button>
                        </Box>
                    </Box>
                    <NewsSection posts={posts} />
                </Container>
            </Box>
            <Box
                sx={{
                    background: `linear-gradient(170deg, ${colors.darkGreen50} 50%, #fff calc(50% + 1px))`,
                }}
                textAlign="center">
                <Container>
                    <TitleWithBg
                        variant="h3"
                        component="h2"
                        mb={2}
                        title={meetTheTeam.sectionName}
                        bgcolor="transparent"
                        color={tokens.brand.secondary}
                        fontWeight="600"
                    />
                    <TeamWrapper>
                        <TeamImage
                            src={meetTheTeam.image.node.sourceUrl}
                            alt={meetTheTeam.image.node.altText}
                        />

                        <TeamContent>
                            <Typography
                                sx={{
                                    fontSize: theme.typography.h3.fontSize,
                                }}>
                                {meetTheTeam.title}
                            </Typography>
                            <Typography
                                sx={{
                                    fontSize: 15,
                                }}>
                                {meetTheTeam.intro}
                            </Typography>
                            <Link
                                href={RouteName.MEET_THE_TEAM}
                                color="primary"
                                passHref>
                                <Button
                                    variant="text"
                                    endIcon={<ArrowForward />}>
                                    {t("meetTheTeam")}
                                </Button>
                            </Link>
                        </TeamContent>
                    </TeamWrapper>
                </Container>
            </Box>
            <NewsletterSignup
                title={newsletterSignupHeader}
                description={newsletterSignupDescription}
            />
            <Box
                sx={{
                    background: "white",
                    position: "relative",
                    zIndex: 1,
                    [theme.breakpoints.up(810)]: {
                        paddingBottom: theme.spacing(5),
                    },
                }}>
                <Container
                    sx={{
                        display: { sm: "flex" },
                        gap: 2,
                        alignItems: "center",
                    }}>
                    <a
                        href={affiliateLink.url}
                        target="_blank"
                        rel="noreferrer">
                        <Button
                            sx={{
                                minWidth: 200,
                                width: "100%",
                                whiteSpace: {
                                    xs: "unset",
                                    lg: "nowrap",
                                },
                            }}
                            purpose="secondary">
                            {affiliateLink.title}
                        </Button>
                    </a>
                    <LogoSlider logos={logosFormatted} />
                </Container>
            </Box>
        </>
    );
};

export default HomePage;
