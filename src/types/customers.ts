import type { ReviewSectionKey, SectionReview } from "@/utils/sectionReview";
import type { EvidenceFile } from '@/types/evidence';

export type CustomerGridRow = {
  id: string;
  /** Furthest work stage (row colour). */
  stage?: string | null;
  trBpNo: string;
  customerName: string;
  fullAddress: string;
  mobileNo: string;
  projectName: string;
  status: string;
  canOpen: boolean;
};

export type CustomerGridColumnKey = keyof Pick<
  CustomerGridRow,
  'trBpNo' | 'customerName' | 'projectName' | 'status' | 'mobileNo' | 'fullAddress'
>;

export type CustomerStatus = 'Active' | 'Pending' | 'On Hold' | 'Completed';
export type ConnectionType = 'Domestic' | 'Commercial' | 'Industrial';

export type CustomerConnectionDetails = {
  reportNoGi: string;
  reportNoGc: string;
  reportNoConversion: string;
  trBpNo: string;
  mobileNo: string;
  customerName: string;
  fullAddress: string;
  scheme: string;
  plumberName: string;
  jobCardDone: string;
  connectionType: ConnectionType;
  houseType: string;
};

export type CustomerSurvey = {
  surveyId: string;
  surveyDate: string;
  assignedSurveyor: string;
  siteAccessibility?: string;
  meterPlacement?: string;
  pipelineRoute?: string;
  civilWorkRequired?: string;
  workableStatus: 'Workable' | 'Partially Workable' | 'Not Workable';
  approvalStatus: 'Draft' | 'Submitted' | 'In Review' | 'Approved' | 'Sent Back' | 'Rejected';
  initialMeasurements: string;
  obstaclesRemarks: string;
  notes?: string;
  reason?: string;
  recommendedAction?: string;
  expectedResolutionDate?: string;
  sentBackRemarks?: string;
  revisions?: {
    revisionNo: number;
    status: string;
    remarks: string;
    date: string;
  }[];
  gpsLocation: string;
  photos: string[];
  evidence?: EvidenceFile[];
};

export type GiMeasurements = {
  tfToRegulator: string;
  inlet: string;
  outlet: string;
  totalGiPipeHalfInch: string;
  giPipeThreeQuarterInch: string;
  giPipeOneInch: string;
  giPipeOneAndHalfInch: string;
  giPipeTwoInch: string;
  giTestingDate?: string;
  giTestTime1?: string;
  giTestPressure1?: string;
  giTestTime2?: string;
  giTestPressure2?: string;
  giTestTime3?: string;
  giTestPressure3?: string;
  giTestTime4?: string;
  giTestPressure4?: string;
  commonRiserLength?: string;
  commonRiserHouses?: string;
  commonRiserPerHouse?: string;
  evidence?: EvidenceFile[];
  approvalStatus?: 'draft' | 'submitted' | 'approved';
  approvalComments?: string;
};

export type IsolationFittings = {
  isolationValveHalfInch: string;
  isolationValveThreeQuarterInch: string;
  isolationValveOneInch: string;
  isolationValveOneAndHalfInch: string;
  isolationValveTwoInch: string;
  applianceValveHalfInch: string;
  regulator6BarTo100Mbar: string;
  regulator6BarTo21Mbar: string;
  regulator100MbarTo21Mbar: string;
  warningPlate: string;
  clampHalfInch: string;
  elbowHalfInch: string;
  teeHalfInch: string;
  extraGiAbove10Metres: string;
  evidence?: EvidenceFile[];
};

export type FittingsAccessories = {
  clampHalfInch: string;
  clampThreeInchToHalfInch: string;
  elbowHalfInch: string;
  mfElbowHalfInch: string;
  socketHalfInch: string;
  teeHalfInch: string;
  nippleTwoInch: string;
  nippleThreeInch: string;
  nippleFourInch: string;
  reducerElbowThreeQuarterToHalfInch: string;
  threeQuarterInchToThreeInch: string;
  unionHalfInch: string;
  plugHalfInch: string;
  fittingsOneAndHalfInch: string;
  fittingsTwoInch: string;
  elbowThreeQuarterInch?: string;
  elbowOneInch?: string;
  teeThreeQuarterInch?: string;
  teeOneInch?: string;
  socketThreeQuarterInch?: string;
  socketOneInch?: string;
  plugThreeQuarterInch?: string;
  plugOneInch?: string;
  clampThreeQuarterInch?: string;
  clampOneInch?: string;
  heightClampHalfBy4Inch?: string;
  heightClampHalfBy6Inch?: string;
  meterAdapterSet?: string;
  unionThreeQuarterInch?: string;
  unionOneInch?: string;
  nippleThreeQuarterBy2Inch?: string;
  nippleThreeQuarterBy3Inch?: string;
  nippleThreeQuarterBy4Inch?: string;
  nippleOneBy2Inch?: string;
  nippleOneBy3Inch?: string;
  nippleOneBy4Inch?: string;
  reducerElbowOneToHalfInch?: string;
  reducerTeeThreeQuarterToOneInch?: string;
  reducerTeeThreeQuarterToHalfInch?: string;
  reducerSocketOneToThreeQuarterInch?: string;
  reducerSocketOneToHalfInch?: string;
  meterClamp?: string;
  nippleThreeQuarterBy6Inch?: string;
  nippleOneBy5Inch?: string;
  nippleOneHalfBy2Inch?: string;
  mfElbowThreeQuarterInch?: string;
  reducerCouplerThreeQuarterToHalfInch?: string;
  redTeeOneByHalfInch?: string;
  redTeeOneByThreeQuarterInch?: string;
  reducerSocketOneHalfToThreeQuarterInch?: string;
  gutkaHalfInch?: string;
  gutkaThreeQuarterInch?: string;
  gutkaOneInch?: string;
  regulatorBushing?: string;
  regulatorAdaptor?: string;
  rccGuard?: string;
  remarks?: string;
  evidence?: EvidenceFile[];
};

export type LmcLayingStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Completed'
  | 'Not Required'
  | 'On Hold';

export type LmcTestingStatus = 'Pending' | 'In Progress' | 'Passed' | 'Failed' | 'Not Required' | 'On Hold';
export type LmcPurgingStatus = 'Pending' | 'In Progress' | 'Completed' | 'Not Required' | 'On Hold';
export type LmcPipeStatus = LmcLayingStatus | LmcTestingStatus | LmcPurgingStatus;

export type LmcPipeRecord = {
  id: string;
  pipeSize: '20 mm' | '32 mm' | '63 mm' | '90 mm' | '125 mm' | 'Other';
  lengthMetres: string;
  layingDate: string;
  testingDate: string;
  purgingDate: string;
  layingStatus: LmcLayingStatus;
  testingStatus: LmcTestingStatus;
  purgingStatus: LmcPurgingStatus;
  jointFittingDetails: string;
  remarks: string;
  evidence: EvidenceFile[];
};

export type LmcPipelineWork = {
  pipeRecords: LmcPipeRecord[];
  fourMetresUnderGc: string;
  fourMetresAboveGc: string;
  tfHalfInch: string;
  tfOneInch: string;
  pcc: string;
  rccNalaCrossing: string;
  paverBlocks: string;
  malua: string;
  hardRock: string;
  civilRemarks?: string;
  civilEvidence?: EvidenceFile[];
  approvalStatus?: 'draft' | 'submitted' | 'approved';
  approvalComments?: string;
};

export type MdpeFittings = {
  saddle90To32Mm: string;
  saddle63To32Mm: string;
  saddle32To20Mm: string;
  tee90Mm: string;
  tee32Mm: string;
  tee20Mm: string;
  reducerCoupler90To63Mm: string;
  reducerCoupler63To32Mm: string;
  reducerCoupler32To20Mm: string;
  coupler90Mm: string;
  coupler32Mm: string;
  coupler20Mm: string;
  endCap90Mm: string;
};

/** Customer's signature, drawn on the phone: SVG paths on a width x height canvas. */
export type CustomerSignature = {
  paths: string[];
  width: number;
  height: number;
  signerName: string;
  signedAt: string;
};

export type CommissioningConversion = {
  meterNo: string;
  installationDate: string;
  commissioningDate: string;
  conversionDate: string;
  regulatorPressure: string;
  regulatorNo: string;
  meterType: string;
  meterReading: string;
  nonConversionRemark: string;
  rfcVisitDate?: string;
  checkLeakTest?: string;
  checkMeterFixed?: string;
  checkApplianceHose?: string;
  checkFlame?: string;
  checkBriefed?: string;
  checkEmergencyNo?: string;
  checkWarningPlate?: string;
  evidence?: EvidenceFile[];
  approvalStatus?: 'draft' | 'submitted' | 'approved';
  approvalComments?: string;
  customerSignature?: CustomerSignature | null;
};

export type BillingCompletion = {
  paymentStatus: string;
  paymentMode: string;
  initialAmount: string;
  jmrDone: boolean;
  jmrSubmittedInPbg: boolean;
  giBillDone: boolean;
  gcBillDone: boolean;
  conversionBillDone: boolean;
  remark: string;
  evidence?: EvidenceFile[];
};

export type CustomerDocument = {
  id: string;
  category: string;
  fileName: string;
  status: string;
  evidence?: EvidenceFile;
};

export type CompletionStatus = "NOT_STARTED" | "IN_PROGRESS" | "DONE";

export type CompletionSectionKey =
  | "giMeasurements"
  | "valvesRegulators"
  | "fittingsAccessories"
  | "mdpeFittings"
  | "gc"
  | "valveChamber"
  | "poleMarker"
  | "routeMarker"
  | "preCommissioning"
  | "connection"
  | "siteExpenses";

export type SectionCompletionResult = {
  status: CompletionStatus;
  requiredFields: string[];
  missingRequiredFields: string[];
};

export type CustomerSectionCompletion = {
  survey: SectionCompletionResult;
  commissioning: SectionCompletionResult;
  giMeasurements: SectionCompletionResult;
  valvesRegulators: SectionCompletionResult;
  fittingsAccessories: SectionCompletionResult;
  mdpeFittings: SectionCompletionResult;
  lmc: SectionCompletionResult;
  gc: SectionCompletionResult;
  valveChamber: SectionCompletionResult;
  poleMarker: SectionCompletionResult;
  routeMarker: SectionCompletionResult;
  preCommissioning: SectionCompletionResult;
  connection: SectionCompletionResult;
  siteExpenses: SectionCompletionResult;
};

export type CustomerCompletionAudit = {
  gcCompletedOn: string | null;
  gcCompletedBy: string | null;
  valveChamberCompletedOn: string | null;
  valveChamberCompletedBy: string | null;
  preCommissioningCompletedOn: string | null;
  preCommissioningCompletedBy: string | null;
  poleMarkerCompletedOn: string | null;
  poleMarkerCompletedBy: string | null;
  routeMarkerCompletedOn: string | null;
  routeMarkerCompletedBy: string | null;
  connectionCompletedOn: string | null;
  connectionCompletedBy: string | null;
  siteExpensesCompletedOn: string | null;
  siteExpensesCompletedBy: string | null;
};

export type CustomerRecord = {
  id: string;
  status: CustomerStatus;
  projectName: string;
  city: string;
  createdDate: string;
  /** Who added the customer (user id). */
  createdBy?: string | null;
  /** Furthest work stage, from the list endpoint (row colour). */
  stage?: string | null;
  /** Admin lock: editable only after opening it with the lock's PIN. */
  isLocked?: boolean;
  /** Approval of each section a supervisor submits (utils/sectionReview.ts). */
  reviews?: Partial<Record<ReviewSectionKey, SectionReview>>;
  lockedByName?: string;
  customerConnection: CustomerConnectionDetails;
  survey: CustomerSurvey;
  giMeasurements: GiMeasurements;
  isolationFittings: IsolationFittings;
  fittingsAccessories?: FittingsAccessories;
  lmcPipelineWork: LmcPipelineWork;
  mdpeFittings: MdpeFittings;
  commissioningConversion: CommissioningConversion;
  billingCompletion: BillingCompletion;
  documents: CustomerDocument[];
  customFields?: Record<string, string | boolean>;
  sectionCompletion?: CustomerSectionCompletion;
  completionAudit?: CustomerCompletionAudit;
};
