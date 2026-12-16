# Comment बाज़ • हर खबर पर आपकी राय

## Staging and launch

Use Node 22 or 24 with npm ci and npm start. Serve public pages and /admin from the same Express HTTPS origin. Static hosting alone cannot run this CMS. Test with a separate MONGODB_URI and MONGODB_DB before replacing an existing deployment. Back up production data and uploads. Startup runs the existing metadata and thumbnail backfills. Retain existing database and collection names on migration.

1. Configure KJ_ADMIN_PASSWORD and KJ_REPORTER_PASSWORD as distinct new random secrets of at least 16 characters in the host secret manager. Leave reporter unset if unnecessary. Retire old public admin bundles, sessions and deployments. Use one instance for in-memory sessions and rate limits. Sessions expire after eight hours or restart.
2. Set SITE_URL to the verified HTTPS origin. Keep AUTOMATION_ENABLED off during staging and check the saved automation setting in MongoDB. Use a fresh staging database. Keep notification credentials and INDEXNOW_KEY unset until production. Set a domain-specific IndexNow key when ready.
3. Confirm the existing contact email, complaint handling details, old stored ads, image rights and site settings. Review the published archive for old branding and remove sample content. Review privacy, AI, ads and grievance disclosures before launch.
4. Run node --test studio.test.cjs. Test admin and reporter login, denial of unauthenticated changes, article upload, language switch, redirects, approval, schedule cancellation, publication, stock search, campaigns, moderation and logout. Check mobile and desktop with real feeds. Roll back by restoring the prior release and backup to a restricted environment. Keep the legacy admin offline.

## News desk

Use News Updates for AI drafts and Manual CMS for your own stories. Confirm names, dates, claims and usage rights. Enter the source and image attribution in the approval dialog. Bulk approval is disabled. Leave the time blank for immediate publication. A running server checks approved schedules every 30 seconds. Use रिपोर्ट और समीक्षा to cancel a schedule or restore archived items. Automated drafts are archived during automation runs after CB_ARCHIVE_HOURS (default 48, measured from source publication). Restored items are exempt. The feed freshness window remains 12 hours.

OPENAI_API_KEY enables generation. CB_AUTO_IMAGES=true opts into paid images. PEXELS_API_KEY and PIXABAY_API_KEY enable previews, with direct search links otherwise. Check the original license and upload a permitted copy. Disclose generated images. Neither source verification nor license clearance is automatic.

## Money and feedback

Ad Manager collects client, inclusive IST dates, fee and payment status. रिपोर्ट और समीक्षा shows current campaign totals, the latest 100 ledger entries, moderation and archive queues. Copy a campaign summary from that panel. Manual AI bills are expenses. Usage counters are separate estimates using optional CB_INPUT_INR_PER_MILLION, CB_OUTPUT_INR_PER_MILLION and CB_IMAGE_INR. They exclude retries without successful responses. Reconcile against provider invoices. Deleting an ad removes its counters and fee from current totals. Preserve your accounting records separately.

Views are browser observations at 50% visibility. They and anonymous polls are indicative, not audited unique traffic. AdSense units are excluded. Configure consent, publisher approval and real ad units separately. Anonymous comments require moderation. Limit spam and monitor submissions before scaling.

## Solo publishing workflow

New RSS drafts use an in-house headline graphic by default. Automated imports skip third-party feed photos. CB_AUTO_IMAGES remains opt-in. In the approval dialog compare the original headline, publication time and any flagged figures with the linked article. Figures come from the RSS title and summary only. A missing number can be legitimate and a matching number can still be wrong. Retain permission records for uploads. Publication requires a human review, including for scheduled posts.

The review panel exports cumulative campaign totals in CSV, per client campaign or for all direct campaigns. CTR is clicks divided by observed impressions. The outstanding balance includes all unpaid direct campaigns, including inactive ones. AdSense is separate. The public reader may reuse the last successful published feed for up to five minutes in a warm instance during an outage.

## Optional Google configuration

GA_MEASUREMENT_ID accepts a GA4 G- identifier. GOOGLE_SITE_VERIFICATION accepts the Search Console verification token. ADSENSE_CLIENT_ID accepts ca-pub- followed by 16 digits for the direct seller entry in /ads.txt and homepage verification. Use standard AdSense display unit markup or a numeric slot with a configured publisher ID in Ad Manager. A saved unit with an embedded client ID can run without the environment setting. Arbitrary scripts in managed AdSense fields are unsupported. Keep advertiser banners in separate campaigns.

The cookie preferences button enables separate opt-ins for GA4 and Google display units. Global Privacy Control and Do Not Track suppress these loaders. This UI is not a certified CMP. Google account approval, applicable regional consent requirements, external verification and billing remain separate. Do not configure ads before meeting those requirements.
