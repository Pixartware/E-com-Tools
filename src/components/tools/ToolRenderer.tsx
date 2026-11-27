"use client";

import { LabelCropperTool } from "./LabelCropperTool";
import { ShipmentReportTool } from "./ShipmentReportTool";
import { ShippingRateCalculatorTool } from "./ShippingRateCalculatorTool";
import { VolumetricWeightTool } from "./VolumetricWeightTool";
import { PolybagSizeTool } from "./PolybagSizeTool";
import { PackagingMaterialFinderTool } from "./PackagingMaterialFinderTool";
import { MrpTagGeneratorTool } from "./MrpTagGeneratorTool";
import { SkuBarcodeLabelsTool } from "./SkuBarcodeLabelsTool";
import { SkuIdGeneratorTool } from "./SkuIdGeneratorTool";
import { PaymentReconciliationTool } from "./PaymentReconciliationTool";
import { PriceCalculatorTool } from "./PriceCalculatorTool";
import { ReturnLossCalculatorTool } from "./ReturnLossCalculatorTool";
import { RoasCalculatorTool } from "./RoasCalculatorTool";
import { GstInvoiceGeneratorTool } from "./GstInvoiceGeneratorTool";
import { GstCalculatorTool } from "./GstCalculatorTool";
import { Gstr1ReportMakerTool } from "./Gstr1ReportMakerTool";
import { GstVerificationTool } from "./GstVerificationTool";
import { EwayBillCheckerTool } from "./EwayBillCheckerTool";
import { AutoListingTemplatesTool } from "./AutoListingTemplatesTool";
import { ListingAnalyzerTool } from "./ListingAnalyzerTool";
import { ListingPhotoMakerTool } from "./ListingPhotoMakerTool";
import { ThankYouCardMakerTool } from "./ThankYouCardMakerTool";
import { WhatsappLinkGeneratorTool } from "./WhatsappLinkGeneratorTool";
import { TicketWriterTool } from "./TicketWriterTool";
import { FakeEmailCheckerTool } from "./FakeEmailCheckerTool";
import { ImageToPdfTool } from "./ImageToPdfTool";
import { BusinessRegistrationDocsTool } from "./BusinessRegistrationDocsTool";
import { DocumentsToSellOnlineTool } from "./DocumentsToSellOnlineTool";
import { HsnCodeFinderTool } from "./HsnCodeFinderTool";
import { TrademarkClassFinderTool } from "./TrademarkClassFinderTool";

export function ToolRenderer({ slug }: { slug: string }) {
  switch (slug) {
    case "label-cropper":
      return <LabelCropperTool />;
    case "shipment-report":
      return <ShipmentReportTool />;
    case "shipping-rate-calculator":
      return <ShippingRateCalculatorTool />;
    case "volumetric-weight-calculator":
      return <VolumetricWeightTool />;
    case "polybag-size-calculator":
      return <PolybagSizeTool />;
    case "packaging-material-finder":
      return <PackagingMaterialFinderTool />;
    case "mrp-tag-generator":
      return <MrpTagGeneratorTool />;
    case "sku-barcode-labels":
      return <SkuBarcodeLabelsTool />;
    case "sku-id-generator":
      return <SkuIdGeneratorTool />;
    case "payment-reconciliation":
      return <PaymentReconciliationTool />;
    case "price-calculator":
      return <PriceCalculatorTool />;
    case "return-loss-calculator":
      return <ReturnLossCalculatorTool />;
    case "roas-calculator":
      return <RoasCalculatorTool />;
    case "gst-invoice-generator":
      return <GstInvoiceGeneratorTool />;
    case "gst-calculator":
      return <GstCalculatorTool />;
    case "gstr1-report-maker":
      return <Gstr1ReportMakerTool />;
    case "gst-verification":
      return <GstVerificationTool />;
    case "e-way-bill-checker":
      return <EwayBillCheckerTool />;
    case "auto-listing-templates":
      return <AutoListingTemplatesTool />;
    case "listing-analyzer":
      return <ListingAnalyzerTool />;
    case "listing-photo-maker":
      return <ListingPhotoMakerTool />;
    case "thank-you-card-maker":
      return <ThankYouCardMakerTool />;
    case "whatsapp-link-generator":
      return <WhatsappLinkGeneratorTool />;
    case "ticket-writer":
      return <TicketWriterTool />;
    case "fake-email-checker":
      return <FakeEmailCheckerTool />;
    case "image-to-pdf":
      return <ImageToPdfTool />;
    case "business-registration-documents":
      return <BusinessRegistrationDocsTool />;
    case "documents-to-sell-online":
      return <DocumentsToSellOnlineTool />;
    case "hsn-code-finder":
      return <HsnCodeFinderTool />;
    case "trademark-class-finder":
      return <TrademarkClassFinderTool />;
    default:
      return null;
  }
}
