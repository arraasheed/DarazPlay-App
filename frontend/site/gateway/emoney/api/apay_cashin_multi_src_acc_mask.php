<!DOCTYPE html><html><head><style type="text/css">@charset "UTF-8";[ng\:cloak],[ng-cloak],[data-ng-cloak],[x-ng-cloak],.ng-cloak,.x-ng-cloak,.ng-hide:not(.ng-hide-animate){display:none !important;}ng\:form{display:block;}.ng-animate-shim{visibility:hidden;}.ng-anchor{position:absolute;}</style><meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="content-type" content="text/html; charset=UTF-8">
    <meta charset="utf-8">

    
        <link rel="preconnect" href="https://fonts.gstatic.com">
        <link href="https://fonts.googleapis.com/css2?family=Ubuntu:wght@300;400;500;700&amp;display=swap" rel="stylesheet">
        <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&amp;display=swap" rel="stylesheet">
        <!--<link rel="stylesheet" type="text/css" href="../css/style.css">
	<link rel="stylesheet" type="text/css" href="../css/style-new.css?v=20190621">
	<link rel="stylesheet" type="text/css" href="deposit_page/styles/common.css?v=2">-->
        <link rel="stylesheet" type="text/css" href="deposit_page/styles/common.css?v=20261213222353"><link rel="stylesheet" type="text/css" href="deposit_page/styles/bpay-style.css?v=20261213222353">        <title>Fund Transfer</title>

        <script src="../js/angular/angular.min.js"></script>
        <script src="../js/angular/angular-touch.js"></script>
        <script src="../js/angular/angular-animate.js"></script>
        <!--<link rel="stylesheet" href="https://maxcdn.bootstrapcdn.com/bootstrap/3.3.7/css/bootstrap.min.css"> 
	<script src="https://ajax.googleapis.com/ajax/libs/jquery/3.3.1/jquery.min.js"></script>
	<script src="https://maxcdn.bootstrapcdn.com/bootstrap/3.3.7/js/bootstrap.min.js"></script>-->
        <script src="../js/bpay_fund_multi_src_acc.js?v=20261213222353"></script><script src="../js/config.js?v=20261213222353"></script>    </head>

    <body ng-app="EMoney" class="ng-scope">
        <div class="main-container">
            <div id="kontainer" ng-controller="appCtrl" class="ng-scope">
                <input type="hidden" value="APDP01" id="MerchantCode"> <input type="hidden" value="084b2cd7-9cda-4872-93f4-586fb086e6cc" id="CustomerCode"> <input type="hidden" value="1634069114" id="TransactionId"> <input type="hidden" value="75520515" id="FutureId"> <input type="hidden" value="5000.00" id="Amount"> <input type="hidden" value="NAGAD" id="Bank"> <input type="hidden" value="https://ialb.b888d888888.com/page/api/pg/pg_result.jsp?w=https://darazplay.life" id="reurl"> <input type="hidden" value="01354759184" id="DestAccNo"> <input type="hidden" value="" id="SourceAccNo"> <input type="hidden" value="" id="AccountId"> <input type="hidden" value="" id="Timestamp"> <input type="hidden" value="" id="Notes2"> <input type="hidden" value="Bank Nagad" id="BankName"> <input type="hidden" value="TM772T - NAGAD - 9184" id="AccountName"> <input type="hidden" value="%5B%2201994339725%22%5D" id="SourceAccountOption"> <div class="bpay-container" id="bpay-container">
    <div class="background-top"></div>
    <div class="bpay-timer">
        <!--<div class="bpay-timer-title">TRANSFER</div>-->
        <div class="bpay-timer-title">ক্যাশ আউট</div>
        <div class="bpay-timer-count ng-binding">18:47</div>
        <!--<div class="bpay-timer-subtitle">Time Remaining</div>-->
        <div class="bpay-timer-subtitle">অবশিষ্ট সময়</div>
    </div>
    <div class="bpay-body">
        <div class="bpay-body-logo">
            <!-- ngIf: myData.bank == 'NAGAD' --><img src="deposit_page/assets/nagad-logo.png" alt="nagad" ng-if="myData.bank == 'NAGAD'" class="ng-scope" style=""><!-- end ngIf: myData.bank == 'NAGAD' -->
            <!-- ngIf: myData.bank == 'ROCKET' -->
            <!-- ngIf: myData.bank == 'BKASH' -->
            <!-- ngIf: myData.bank == 'UPAY' -->
        </div>
        <!--<div class="bpay-body-label">Please make your transfer to the current <span ng-if="myData.bank == 'NAGAD'">Nagad</span><span ng-if="myData.bank == 'ROCKET'">Rocket</span><span ng-if="myData.bank == 'BKASH'">bKash</span> number shown below. Ensure you have entered the correct transaction ID.</div>-->
        <!-- ngIf: myData.bank == 'NAGAD' --><div class="bpay-body-label ng-scope" ng-if="myData.bank == 'NAGAD'" style="">নিচের এজেন্ট নম্বরে অনুরোধ করা পরিমাণ ক্যাশ আউট নিশ্চিত করুন এবং সঠিক ট্রানজেক্শন আইডি লিখে সাবমিট করুন।</div><!-- end ngIf: myData.bank == 'NAGAD' -->
        <!-- ngIf: myData.bank == 'ROCKET' -->
        <!-- ngIf: myData.bank == 'BKASH' -->
        <div class="bpay-body-table">
            <table>
                <tbody><tr>
                    <!--<td class="width-40">Amount :</td>-->
                    <td class="width-40">পরিমাণ:</td>
                    <td class="td-value ng-binding" colspan="2">5,000.00</td>
                </tr>
                <tr>
                    <td class="width-40">
                        <!-- ngIf: myData.bank == 'NAGAD' --><span ng-if="myData.bank == 'NAGAD'" class="ng-scope" style="">নগদ এজেন্ট নাম্বার:</span><!-- end ngIf: myData.bank == 'NAGAD' -->
                        <!-- ngIf: myData.bank == 'ROCKET' -->
                        <!-- ngIf: myData.bank == 'BKASH' -->
                    </td>
                    <!--<td class="width-40">বিকাশ এজেন্ট নম্বর:</td>-->
                    <td class="td-value ng-binding" colspan="1">013*****184</td>
                    <td style="width:20px;">
                         <img src="deposit_page/assets/paste.svg" alt="copy" style="width:20px; background-color: #006A4E; color:white; padding: 2px; border-radius: 4px;" ng-click="copyToClipboard()">
                    </td>
                </tr>
                <tr>
                    <td colspan="3">
                        নোট: সম্পূর্ণ এজেন্ট নম্বরটি কপি করতে <img src="deposit_page/assets/paste.svg" alt="copy" style="width:20px; background-color: #006A4E; color:white; padding: 2px; border-radius: 4px;"> এখানে ক্লিক করুন।
                    </td>
                </tr>
                <tr>
                    <!--<td class="width-40">Transfer From :</td>-->
                    <td class="width-40">ক্যাশ আউট ফ্রম:</td>
                    <!--<td class="width-50px">+88 </td>-->
                    <td class="td-input" colspan="2">
                        <!--<input type="text" placeholder="11 সংখ্যার মোবাইল নম্বর" class="bpay-input" ng-model="bpay.fromAccNo" ng-disabled="!isAllowChangePhone"  />-->
                        <select ng-model="bpay.fromAccNo" class="ng-pristine ng-untouched ng-valid ng-empty"><option value="? string: ?"></option>
                            <!-- ngRepeat: item in sourceAccountOption --><option ng-repeat="item in sourceAccountOption" value="01994339725" class="ng-binding ng-scope" style="">01994339725</option><!-- end ngRepeat: item in sourceAccountOption -->
                        </select>
                    </td>
                </tr>
                <!--<tr>
                    <td colspan="3"><span ng-if="!isAllowChangePhone" style="font-size:10px; color:black;"> Transfer is allowed only from your registered mobile number.</span></td>
                </tr>-->
                <tr>
                    <!--<td class="width-40">Transaction ID :</td>-->
                    <td class="width-40">ট্রানসাকশান আইডি:</td>
                    <td class="td-input" colspan="2">
                        <input type="text" placeholder="ট্রানসাকশান আইডি লিখুন" class="bpay-input ng-pristine ng-untouched ng-valid ng-empty" ng-model="bpay.transid">
                    </td>
                </tr>
            </tbody></table>
        </div>
        <div class="bpay-body-button">
            <button ng-click="bpaySubmit()">সাবমিট করুন</button>
        </div>
        <div class="bpay-body-logo2">
            <img src="deposit_page/assets/bpay-logo.png" alt="bpay">
        </div>
    </div>
    <div class="bpay-success-container ng-hide" ng-show="bpay.success">
    <div class="bpay-mid-section">
        <img class="bpay-icon" src="deposit_page/assets/bpay-success.png" alt="success">
        <div class="title-status">সফলভাবে জমা দেওয়া হয়েছে</div>
        <div class="content-status">লেনদেন সফলভাবে জমা দেওয়া হয়েছে।<br>
            লেনদেন অনুমোদিত হওয়ার জন্য অনুগ্রহ করে কয়েক মিনিট অপেক্ষা করুন৷<br><br>
            আপনি এখন এই পপ আপ ব্রাউজারটি বন্ধ করে মূল সাইটে ফিরে যেতে পারেন।</div>
        <div class="btn-close-container">
            <button class="btn-close" ng-click="closeWindow()">বন্ধ</button>
        </div>
    </div>
    <div class="bpay-success-logo-container">
        <img class="bpay-logo-white" src="deposit_page/assets/bpay-logo-white.png" alt="logo white">
    </div>
</div><div class="bpay-success-container ng-hide" ng-show="bpay.cancel">
	<div class="bpay-mid-section">
        <img class="bpay-icon" src="deposit_page/assets/bpay-failed.png" alt="cancel">
        <div class="title-status">TRANSACTION CANCELLED</div>
        <div class="content-status">You have cancelled your transaction.</div>
        <div class="btn-close-container">
            <button class="btn-close" ng-click="closeWindow()">Close this window</button>
        </div>
    </div>
    <div class="bpay-success-logo-container">
        <img class="bpay-logo-white" src="deposit_page/assets/bpay-logo-white.png" alt="logo white">
    </div>
</div><!---START TOAST---->
<div class="custom-toast-container ng-hide" ng-show="toast.isShow">
	<div class="custom-toast-box ng-binding">
		
	</div>
</div>
<!---FINISH TOAST----><!---START ALERT---->
<div class="custom-loading-container ng-hide" ng-show="isLoadingNew">
	<div class="custom-loading-box">
		<div class="custom-loading-img">
			<img src="deposit_page/assets/minifindstore_spin.gif" alt="loading">
		</div>
		<div class="custom-loading-percent ng-binding ng-hide" ng-show="loadingPercent != undefined">
			 %
		</div>
		<div class="custom-loading-message ng-binding">
			
		</div>
	</div>
</div>
<!---FINISH ALERT---->
            </div>
        </div>
    <script type="module" src="https://static.cloudflareinsights.com/beacon.min.js/vce701823e78c4301a35b7e07294d87301792088814092" integrity="sha512-UKNk8GbxkABxKcXYuLkO16EleLGUkcvJWtpSNmExE0Too3ZaFAxTscNWEc1OdAv5/BikHawapSCaiD2XCmp+Bw==" data-cf-beacon="{&quot;version&quot;:&quot;2024.11.0&quot;,&quot;token&quot;:&quot;0c9d9efe4d224fc78aea2fa9f3813223&quot;,&quot;r&quot;:1,&quot;spa&quot;:2}" crossorigin="anonymous"></script>
<script>(function(){function c(){var b=a.contentDocument||(a.contentWindow&&a.contentWindow.document);if(b){var d=b.createElement('script');d.innerHTML="window.__CF$cv$params={r:'a695a118ab38812c',t:'MTc5NzE3MTgzMw=='};var l=window.parent.location,o;try{o=new URL(l.origin).origin}catch(e){try{o=new URL(new URL(l.href).origin).origin}catch(e){o=''}}var u='/cdn-cgi/challenge-platform/scripts/jsd/main.js?ray=a695a118ab38812c',a=document.createElement('script');a.src=o?new URL(u,o).href:u;document.getElementsByTagName('head')[0].appendChild(a);";b.getElementsByTagName('head')[0].appendChild(d)}}if(document.body){var a=document.createElement('iframe');a.height=1;a.width=1;a.style.position='absolute';a.style.top=0;a.style.left=0;a.style.border='none';a.style.visibility='hidden';document.body.appendChild(a);if('loading'!==document.readyState)c();else if(window.addEventListener)document.addEventListener('DOMContentLoaded',c);else{var e=document.onreadystatechange||function(){};document.onreadystatechange=function(b){e(b);'loading'!==document.readyState&&(document.onreadystatechange=e,c())}}}})();</script>

    

</div><iframe height="1" width="1" style="position: absolute; top: 0px; left: 0px; border-width: medium; border-style: none; border-color: currentcolor; border-image: none; visibility: hidden;"></iframe></body></html>