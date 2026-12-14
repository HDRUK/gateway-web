"use client";

import { useEffect, useState } from "react";
import MuiDialogContent from "@mui/material/DialogContent";
import { useTranslations } from "next-intl";
import Script from "next/script";
import BulletList from "@/components/BulletList";
import { Button, Loading } from "@hdruk/ui";
import Dialog from "@/components/Dialog";
import Link from "@/components/Link";
import Typography from "@/components/Typography";
import useDialog from "@/hooks/useDialog";
import useFullPathname from "@/hooks/useFullPathname";
import {
    CUSTOMER_PORTAL_REPORT_BUG_URL,
    CUSTOMER_PORTAL_SUPPORT_URL,
} from "@/config/hrefs";
import useLoginProviders from "@/hooks/useLoginProviders";
import ProviderLinks from "../ProviderLinks";

const TRANSLATIONS_PROVIDERS_DIALOG = "modules.dialogs.ProvidersDialog";
const oaId = process.env.NEXT_PUBLIC_OA_APP_ID;

const ProvidersDialog = () => {
    const t = useTranslations(TRANSLATIONS_PROVIDERS_DIALOG);
    const [institutionSelectVisible, setInstitutionSelectVisible] =
        useState<boolean>();

    const { hideDialog, store } = useDialog();
    const pathname = useFullPathname();
    // Every provider being switched off individually leaves sign-in just as
    // unavailable as the global kill switch does, and should say so rather
    // than show an empty dialog.
    const { any: anyProviderEnabled } = useLoginProviders();

    useEffect(() => {
        setInstitutionSelectVisible(false);
    }, [store?.dialogComponent]);

    const redirectPath = store.dialogProps?.redirectPath || pathname || "";

    return (
        <Dialog
            titleSx={{ paddingLeft: 8 }}
            title={t("title")}
            keepMounted
            onClose={() => hideDialog()}
            open={!!store?.dialogProps?.isProvidersDialog}>
            <MuiDialogContent sx={{ paddingX: 8 }}>
                {!anyProviderEnabled && (
                    <Typography>{t("loginDisabled")}</Typography>
                )}

                {anyProviderEnabled && !institutionSelectVisible && (
                    <>
                        <p>{t("intro1")}</p>

                        <BulletList
                            items={[
                                { label: t("bulletEnquiries") },
                                { label: t("bulletCollections") },
                                { label: t("bulletCohortDiscovery") },
                            ]}
                        />
                        <ProviderLinks
                            showInstitution={() =>
                                setInstitutionSelectVisible(true)
                            }
                            redirectPath={redirectPath as string}
                        />

                        <Link href={CUSTOMER_PORTAL_SUPPORT_URL}>
                            {t("suggestAnother")}
                        </Link>
                    </>
                )}

                {!institutionSelectVisible && (
                    <Typography sx={{ mt: 2 }}>
                        {t.rich("loginHelp", {
                            link: chunks => (
                                <Link href={CUSTOMER_PORTAL_REPORT_BUG_URL}>
                                    {chunks}
                                </Link>
                            ),
                        })}
                    </Typography>
                )}

                <div
                    style={{
                        display: institutionSelectVisible ? "block" : "none",
                    }}>
                    <Button
                        purpose="link"
                        onClick={() => setInstitutionSelectVisible(false)}>
                        {t("selectAnother")}
                    </Button>

                    <div id="wayfinder">
                        <Loading />
                    </div>

                    {oaId && (
                        <Script
                            id="open-athens-wayfinder"
                            strategy="lazyOnload"
                            dangerouslySetInnerHTML={{
                                __html: `(function(w,a,y,f){
           w._wayfinder=w._wayfinder||function(){(w._wayfinder.q=w._wayfinder.q||[]).push(arguments)};
           p={oaDomain:'hdruk.ac.uk',oaAppId: '${oaId}'};
           w._wayfinder.settings=p;h=a.getElementsByTagName('head')[0];
           s=a.createElement('script');s.async=1;s.referrerPolicy='origin';
           q=Object.keys(p).map(function(key){return key+'='+p[key]}).join('&');
           s.src=y+'v1'+f+"?"+q;h.appendChild(s);}
        )(window,document,'https://wayfinder.openathens.net/embed/','/loader.js');`,
                            }}
                        />
                    )}
                </div>
            </MuiDialogContent>
        </Dialog>
    );
};

export default ProvidersDialog;
