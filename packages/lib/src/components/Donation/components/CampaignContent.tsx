import { h } from 'preact';
import CampaignInfo from './CampaignInfo';
import { isValidHttpUrl } from '../../../utils/isValidURL';

export interface CampaignContentProps {
    logoUrl?: string;
    nonprofitDescription?: string;
    nonprofitName?: string;
    causeName?: string;
    nonprofitUrl?: string;
    bannerUrl?: string;
}

export default function CampaignContent({
    logoUrl = '',
    nonprofitDescription = '',
    nonprofitName = '',
    causeName = '',
    nonprofitUrl = '',
    bannerUrl = ''
}: Readonly<CampaignContentProps>) {
    return (
        <div className="adyen-checkout__campaign">
            {isValidHttpUrl(nonprofitUrl, true) ? (
                <a href={nonprofitUrl} className="adyen-checkout__campaign-link" target="_blank" rel="noopener noreferrer">
                    <CampaignInfo logoUrl={logoUrl} nonprofitName={nonprofitName} causeName={causeName} bannerUrl={bannerUrl} />
                </a>
            ) : (
                <CampaignInfo logoUrl={logoUrl} nonprofitName={nonprofitName} causeName={causeName} bannerUrl={bannerUrl} />
            )}

            {nonprofitDescription && <div className="adyen-checkout__campaign-description">{nonprofitDescription}</div>}
        </div>
    );
}
