/** Ten lines that show every kind of result. Lines 1 and 2 are real companies. */
export const SAMPLE_BATCH = [
  'L17110MH1973PLC019786', // Reliance Industries
  'U72900KA2010PTC086596', // ANI Technologies
  'U62011DC2026PTC123456', // made up: Delhi-II, a code new in 2026
  'AAA-1234', // LLPIN
  'AAB5678', // LLPIN without its hyphen
  'U72200MH1995OPC123456', // warning: One Person Company before 2014
  'L1711OMH1973PLC019786', // letter O instead of zero
  'U74999UK2019PTC009876', // UK is not the CIN code for Uttarakhand
  'U85110KA2004PTC34567', // registration number is one digit short
  'L17110MH1973PLC019786', // duplicate of line 1
].join('\n');
