#!/bin/bash
cd ~/buildflow-pro || { echo "Cannot find ~/buildflow-pro"; read -p "Return to close."; exit 1; }
echo "=================================================="
echo " BuildFlow build 24 - the ExpoSecureStore fix"
echo "=================================================="
echo ""
echo "[1/4] Correcting package versions to match Expo SDK 54..."
npx expo install --fix || { echo "FAILED. Send Claude the error."; read -p "Return to close."; exit 1; }
echo ""
echo "[2/4] Verifying the two that matter..."
node -e "
const w=require('./node_modules/expo/bundledNativeModules.json');
for (const k of ['expo-secure-store','@react-native-async-storage/async-storage']) {
  let i='ABSENT'; try{i=require('./node_modules/'+k+'/package.json').version}catch(e){}
  const okmaj=(w[k].match(/(\d+)/)||[])[1]===(i.match(/(\d+)/)||[])[1];
  console.log((okmaj?'  OK   ':'  FAIL ')+k+'  wants '+w[k]+'  got '+i);
  if(!okmaj) process.exit(1);
}"
if [ $? -ne 0 ]; then echo ""; echo "STOP. Versions still wrong. Do not build. Tell Claude."; read -p "Return to close."; exit 1; fi
echo ""
echo "[3/4] Setting build number to 24..."
python3 -c "
import json
d=json.load(open('app.json')); d['expo']['ios']['buildNumber']='24'
json.dump(d,open('app.json','w'),indent=2); open('app.json','a').write('\n')
print('      buildNumber = 24')"
echo ""
echo "[4/4] Building and submitting. About 15 minutes."
echo "      Leave this window open."
echo ""
npx eas-cli build -p ios --profile production --auto-submit
echo ""
echo "=================================================="
echo " When TestFlight says build 24 is ready:"
echo "   1. Open TestFlight on the iPad"
echo "   2. Confirm App Information reads 1.0.0 (24)"
echo "   3. THEN open the app"
echo "=================================================="
read -p "Press return to close this window. "
