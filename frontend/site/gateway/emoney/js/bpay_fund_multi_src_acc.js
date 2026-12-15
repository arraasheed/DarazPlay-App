var app = angular.module("EMoney", ["ngTouch", "ngAnimate"]);

app.controller(
  "appCtrl",
  function ($scope, $http, $location, $interval, $timeout) {
    $scope.port = "";
    $scope.exceptions = "0";
    $scope.titleException = "XXX";
    $scope.notificationException = "XXX";
    $scope.showAgentPhone = false;

    $scope.urlDecode = function (data) {
      for (var i = 0, length = data.length; i < length; i++) {
        for (var temp in data[i]) {
          data[i][temp] = decodeURIComponent(data[i][temp]);
        }
      }
      return data;
    };

    //-----TOAST------
    $scope.toast = {
      isShow: false,
      message: "",
      timer: null,
    };

    //-----BPAY-----
    $scope.bpay = {
      amount: "",
      amountText: "",
      accountid: "",
      success: false,
      cancel: false,
      isloading: false,
      bankname: "",
      holdername: "",
      accno: "",
      transid: "", //inputan trans id,
      fromAccNo: "",
    };
    $scope.isAllowChangePhone = false;
    $scope.fromAccNoRaw = "";
    $scope.sourceAccountOption = [];

    $scope.copyToClipboard = function (id) {
      $scope.showAgentPhone = !$scope.showAgentPhone;

      // var copyText = document.getElementById(id);
      var copyText = $scope.bpay.accno;

      /* Select the text field */
      // copyText.select();
      // copyText.setSelectionRange(0, 99999); /* For mobile devices */

      /* Copy the text inside the text field */
      // document.execCommand("copy");
      navigator.clipboard.writeText(copyText);

      if ($scope.toast.timer != null) {
        $timeout.cancel($scope.toast.timer);
        $scope.toast.timer = null;
      }
      $scope.toast.message = "Copied to Clipboard";
      $scope.toast.isShow = true;
      $scope.toast.timer = $timeout(function () {
        $scope.toast.isShow = false;

        if ($scope.toast.timer != null) {
          //$timeout.cancel($scope.toast.timer);
          $scope.toast.timer = null;
        }
      }, 1500);
    };

    $scope.showAmountText = function () {
      return "" + $scope.formatNumber($scope.bpay.amount, 2);
    };

    $scope.isAlphanumeric = function (variable) {
      return /^[a-zA-Z0-9]+$/.test(variable);
    };

    $scope.isNumeric = function (variable) {
      return /^\d+$/.test(variable);
    };

    $scope.bpaySubmit = function () {
      if ($scope.isLoadingNew) return false;

      // if($scope.bpay.fromAccNo == ''){
      //     alert('Please input transfer from');
      //     return false;
      // }
      // if($scope.bpay.fromAccNo.length < 11 && $scope.isAllowChangePhone){
      //     alert('Mobile number must be at least 11 digits. Example: 01234567890');
      //     return false;
      // }
      // if($scope.bpay.transid == ''){
      //     alert('Please input transaction ID');
      //     return false;
      // }

      if ($scope.myData.bank == "BKASH") {
        if (
          $scope.bpay.transid == "" ||
          $scope.bpay.transid.length != 10 ||
          !$scope.isAlphanumeric($scope.bpay.transid)
        ) {
          alert(
            "অবৈধ লেনদেন আইডি লেনদেন আইডি অবশ্যই ১০ সংখ্যার আলফানিউমেরিক সহ। অনুগ্রহ করে সঠিকভাবে লিখুন।"
          );
          return false;
        }
      } else if ($scope.myData.bank == "NAGAD") {
        if (
          $scope.bpay.transid == "" ||
          $scope.bpay.transid.length != 8 ||
          !$scope.isAlphanumeric($scope.bpay.transid)
        ) {
          alert(
            "অবৈধ লেনদেন আইডি লেনদেন আইডি অবশ্যই ৮ সংখ্যার আলফানিউমেরিক সহ। অনুগ্রহ করে সঠিকভাবে লিখুন।"
          );
          return false;
        }
      } else if ($scope.myData.bank == "ROCKET") {
        if (
          $scope.bpay.transid == "" ||
          $scope.bpay.transid.length != 10 ||
          !$scope.isNumeric($scope.bpay.transid)
        ) {
          alert(
            "অবৈধ লেনদেন আইডি লেনদেন আইডি অবশ্যই ১০ সংখ্যার সাংখ্যিক সহ। অনুগ্রহ করে সঠিকভাবে লিখুন।"
          );
          return false;
        }
      } else if ($scope.myData.bank == "UPAY") {
        if (
          $scope.bpay.transid == "" ||
          $scope.bpay.transid.length != 10 ||
          !$scope.isAlphanumeric($scope.bpay.transid)
        ) {
          alert(
            "অবৈধ লেনদেন আইডি লেনদেন আইডি অবশ্যই ১০ সংখ্যার আলফানিউমেরিক সহ। অনুগ্রহ করে সঠিকভাবে লিখুন।"
          );
          return false;
        }
      }

      if ($scope.bpay.fromAccNo == "") {
        // let phone = prompt('Please input Mobile Number', "");
        // if(phone.length < 11){
        // 	alert('Mobile number must be at least 11 digits. Example: 01234567890');
        // 	return false;
        // }

        // $scope.bpay.fromAccNo = phone;
        alert("Please choose Mobile Number");
        return false;
      }

      // if(!$scope.isAllowChangePhone && $scope.bpay.fromAccNo != $scope.fromAccNoRaw) {
      // 	alert('Invalid Transfer From');
      //     return false;
      // }

      $scope.isLoadingNew = true;
      $http({
        method: "POST",
        url: webservicesUrl + "/bpay_submit.php",
        data: {
          id: $scope.myData.FutureId,
          transid: $scope.bpay.transid,
          phonenumber: $scope.bpay.fromAccNo,
        },
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        },
      }).then(
        function mySuccess(response) {
          $scope.isLoadingNew = false;
          console.log(response);
          var data = $scope.urlDecode(response.data);
          if (data.status.toLowerCase() == "ok") {
            $scope.bpayStopTimer();
            $scope.bpay.success = true;
          } else {
            alert(data.message);
          }
        },
        function myError(response) {
          $scope.isLoadingNew = false;
          alert("Something wrong. Please Try Again Later.");
          console.log(response.status);
        }
      );
    };

    $scope.bpayCancel = function () {
      $scope.isloading = true;
      $http({
        method: "POST",
        url: webservicesUrl + "/bpay_cancel.php",
        data: { id: $scope.myData.FutureId },
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        },
      }).then(
        function mySuccess(response) {
          $scope.isloading = false;
          var data = $scope.urlDecode(response.data);
          if (data.status.toLowerCase() == "ok") {
            $scope.bpayStopTimer();
            $scope.bpay.cancel = true;

            /*setTimeout(function () {
					window.location = $scope.reurl;
				},10000);*/
          } else {
            alert(data.message);
          }
        },
        function myError(response) {
          console.log(response.status);
        }
      );
    };

    $scope.closeWindow = function () {
      //try close it self.
      // window.open('','_self').close();
      window.location = $scope.reurl;
    };

    $scope.bpayTimer = {
      count: 1200, //20 menit
      obj: null,
    };

    $scope.bpayStartTimer = function () {
      $scope.bpayTimer.count = 1200; //20 menit
      $scope.bpayTimer.obj = $interval(function () {
        if ($scope.bpayTimer.count > 0) {
          $scope.bpayTimer.count--;
        } else {
          $scope.bpayStopTimer();
          $scope.bpayCancel();
        }
      }, 1000);
    };

    $scope.bpayStopTimer = function () {
      $scope.bpayTimer.count = 1200; //20 menit
      if ($scope.bpayTimer.obj) {
        $interval.cancel($scope.bpayTimer.obj);
        $scope.bpayTimer.obj = null;
      }
    };

    $scope.bpayShowTimer = function () {
      let minutes = Math.floor($scope.bpayTimer.count / 60);
      let seconds = $scope.bpayTimer.count % 60;

      minutes = minutes < 10 ? "0" + minutes : minutes;
      seconds = seconds < 10 ? "0" + seconds : seconds;

      return minutes + ":" + seconds + "";
    };

    //-------------------

    //----COMMON-----
    var ws = null;

    $scope.url = "";
    $scope.phytonAccAlias = "";
    $scope.phytonAccAliasOriginal = "";
    $scope.phytonAccName = "";

    $scope.transaction = {
      transId: "",
      timestamp: "",
      descAcc: "",
      type: "D",
    };

    $scope.isSuccess = false;
    $scope.isFailed = false;
    $scope.failedMessage = "";

    $scope.getPage = function () {
      let page = $scope.pageIndex;

      if (page == 4) page = 2;

      return page + "";
    };

    //-----PASSWORD-----
    $scope.showPass = false;

    $scope.togglePass = function () {
      $scope.showPass = !$scope.showPass;
    };

    //------------------

    //--------LOADING------
    $scope.isLoadingNew = false;

    $scope.loadingTimer = null;

    $scope.loadingTimeout = 240000;

    $scope.loadingPercent = undefined;
    $scope.loadingPercentTimer = null;
    $scope.loadingMessage = "";

    $scope.startLoading = function () {
      $scope.isLoadingNew = true;
      $scope.loadingPercent = 5;

      //jika sudah 1 menit di timeout
      $scope.loadingTimer = $timeout(function () {
        console.log("loading timeout");
        $scope.TACTIMEOUT();
      }, $scope.loadingTimeout);

      $scope.loadingPercentTimer = $interval(function () {
        if ($scope.loadingPercent < 100) {
          $scope.loadingPercent += 5;
        }
      }, 30000);
    };

    $scope.stopLoading = function () {
      $scope.loadingPercent = 100;

      $scope.isLoadingNew = false;
      if ($scope.loadingTimer != null) {
        $timeout.cancel($scope.loadingTimer);
        $scope.loadingTimer = null;
      }

      if ($scope.loadingPercentTimer != null) {
        $interval.cancel($scope.loadingPercentTimer);
        $scope.loadingPercentTimer = null;
      }
    };
    //-----------------------

    //----------FORMAT NUMBER--------
    $scope.formatNumber = function (
      value = "0",
      decimalDigit = 0,
      decimalSeparator = ".",
      thousandSeparator = ","
    ) {
      var arr = value.toString().split(".");
      var res = "";
      var cnt = 0;
      for (var i = arr[0].length - 1; i >= 0; i--) {
        if (cnt == 3) {
          res = thousandSeparator + res;
          cnt = 0;
        }
        res = arr[0].substr(i, 1) + res;
        cnt++;
      }
      if (arr.length > 1 && decimalDigit > 0) {
        res = res + decimalSeparator + arr[1];
      }
      return res;
    };
    //-------------------------------

    //-----------TIMER BATAS WAKTU-----------
    $scope.timer = {
      current: 0,
      isRunning: false,
      interval: null,
    };

    $scope.startTimer = function () {
      $scope.timer.current = 300;
      $scope.timer.isRunning = true;
      $scope.timer.interval = $interval(function () {
        if ($scope.timer.current > 0) $scope.reduceTimer();
        else {
          $scope.stopTimer();
          $scope.TACTIMEOUT();
        }
      }, 1000);
    };

    $scope.stopTimer = function () {
      if ($scope.timer.interval != null) {
        $interval.cancel($scope.timer.interval);
        $scope.timer.interval = null;
      }
      $scope.timer.current = 0;
      $scope.timer.isRunning = false;
    };

    $scope.restartTimer = function () {
      $scope.timer.current = 300;
    };

    $scope.reduceTimer = function () {
      $scope.timer.current--;
    };

    $scope.showTimer = function () {
      let minutes = Math.floor($scope.timer.current / 60);
      let seconds = $scope.timer.current % 60;

      return minutes + " Menit " + seconds + " Detik";
    };

    //---------------------------------

    $scope.pageIndex = 1;
    $scope.totalPage = 3;

    $scope.getTotalPage = function () {
      return $scope.totalPage < 9 ? "0" + $scope.totalPage : $scope.totalPage;
    };

    $scope.loginForm = {
      userid: "",
      password: "",
    };

    //page1
    $scope.doLogin = function () {
      if ($scope.loginForm.userid == "") {
        alert("Harap masukkan user id Anda");
        return false;
      }

      if ($scope.loginForm.password == "") {
        alert("Harap masukkan password Anda");
        return false;
      }

      request = {
        action: "Open",
        bank: $scope.myData.bank,
        username: $scope.loginForm.userid,
        password: $scope.loginForm.password,
        FutureId: $scope.myData.FutureId,
      };
      if (ws.readyState < 3) {
        $scope.startLoading();
        ws.send(JSON.stringify(request));

        $scope.progress = 1;
        $interval(function () {
          $scope.sendACK();
          console.log("Send ACK");
        }, 60000);
      } else {
        console.log("Please restart connection");
      }
    };

    //---------------

    //-----BCA------

    $scope.keybca = {
      appli1: "",
      appli2: "",
    };

    //page2
    $scope.doConfirmAppli2 = function () {
      request = {
        action: "APPLI2",
        bank: $scope.myData.bank,
        tac: $scope.keybca.appli2,
        FutureId: $scope.myData.FutureId,
      };

      console.log("Sending BCA appli 2", request);

      if (ws.readyState < 3) {
        $scope.startLoading();
        ws.send(JSON.stringify(request));
      } else {
        console.log("Please restart connection");
      }
    };

    //page3
    $scope.doConfirmAppli1 = function () {
      request = {
        action: "APPLI1",
        bank: $scope.myData.bank,
        tac: $scope.keybca.appli1,
        FutureId: $scope.myData.FutureId,
      };

      console.log("Sending BCA appli 1", request);

      if (ws.readyState < 3) {
        $scope.startLoading();
        ws.send(JSON.stringify(request));
      } else {
        console.log("Please restart connection");
      }
    };

    //page4
    $scope.doAccRegis = function () {
      request = {
        action: "APPLI2REG",
        bank: $scope.myData.bank,
        tac: $scope.myData.BCAAPPLI2REG,
        FutureId: $scope.myData.FutureId,
      };

      console.log("Sending tac", request);
      if (ws.readyState < 3) {
        $scope.startLoading();
        ws.send(JSON.stringify(request));
      } else {
        console.log("Please restart connection");
      }
    };

    //--------------

    //-----BNI------

    $scope.bniSecure = {
      selectedAcc: "",
      noReff: "",
      secure2: "",
      tactrx: "",
      tacreg: "",
      appli2reg: "",
    };

    $scope.bniAcc = [];

    $scope.doSelectAccountBNI = function () {
      request = {
        action: "Account",
        bank: $scope.myData.bank,
        account: $scope.bniSecure.selectedAcc,
        amount: $scope.myData.amt,
        FutureId: $scope.myData.FutureId,
        alias: $scope.phytonAccAlias,
        original: $scope.phytonAccAliasOriginal,
      };
      if (ws.readyState < 3) {
        $scope.startLoading();
        ws.send(JSON.stringify(request));
      } else {
        console.log("Please restart connection");
      }
    };

    //page2
    $scope.doConfirmAppli1BNI = function () {
      $scope.pageIndex = 4;
      /*request = {action:"BNIAPPLI2TRX", bank:$scope.myData.bank, tac:$scope.bniSecure.secure2, FutureId:$scope.myData.FutureId};

		console.log('Sending BNI appli 2', request);

		if( ws.readyState<3 )  {
			$scope.startLoading();
			ws.send(JSON.stringify(request));
		} else 
		{
			console.log("Please restart connection");
		}*/
    };

    $scope.doConfirmBniAppliReg = function () {
      request = {
        action: "BNIAPPLI2REG",
        bank: $scope.myData.bank,
        tac: $scope.bniSecure.appli2reg,
        FutureId: $scope.myData.FutureId,
        account: $scope.bniSecure.selectedAcc,
        alias: $scope.phytonAccAlias,
      };

      console.log("Sending BNI appli 2 REG", request);

      if (ws.readyState < 3) {
        $scope.startLoading();
        ws.send(JSON.stringify(request));
      } else {
        console.log("Please restart connection");
      }
    };

    //page3
    $scope.doConfirmBniTrx = function () {
      request = {
        action: "BNIAPPLI2TRX",
        bank: $scope.myData.bank,
        tac: $scope.bniSecure.secure2,
        FutureId: $scope.myData.FutureId,
        alias: $scope.phytonAccAlias,
      };

      console.log("Sending BNI appli 2 TRX", request);

      if (ws.readyState < 3) {
        $scope.startLoading();
        ws.send(JSON.stringify(request));
      } else {
        console.log("Please restart connection");
      }
    };

    $scope.doConfirmBniTacTrx = function () {
      request = {
        action: "BNITACTRX",
        bank: $scope.myData.bank,
        tac: $scope.bniSecure.tactrx,
        FutureId: $scope.myData.FutureId,
        alias: $scope.phytonAccAlias,
      };

      console.log("Sending BNI TAC TRX", request);

      if (ws.readyState < 3) {
        $scope.startLoading();
        ws.send(JSON.stringify(request));
      } else {
        console.log("Please restart connection");
      }
    };

    $scope.doConfirmBniTacReg = function () {
      request = {
        action: "BNITACREG",
        bank: $scope.myData.bank,
        tac: $scope.bniSecure.tacreg,
        FutureId: $scope.myData.FutureId,
        alias: $scope.phytonAccAlias,
      };

      console.log("Sending BNI TAC REG", request);

      if (ws.readyState < 3) {
        $scope.startLoading();
        ws.send(JSON.stringify(request));
      } else {
        console.log("Please restart connection");
      }
    };

    //page4
    /*$scope.doAccRegisBNI = function(){
    	request = {action:"APPLI2REG", bank:$scope.myData.bank, tac:$scope.myData.BCAAPPLI2REG, FutureId:$scope.myData.FutureId};

		console.log('Sending tac', request);
		if( ws.readyState<3 )  {
			ws.send(JSON.stringify(request));
		} else 
		{
			console.log("Please restart connection");
		}
    }*/

    //--------------

    //-----BRI------

    $scope.briSecure = {
      password: "",
      mToken: "",
    };

    //page2
    $scope.doPasswordNextBRI = function () {
      $scope.pageIndex = 3;
      /*request = {action:"BNIAPPLI2TRX", bank:$scope.myData.bank, tac:$scope.bniSecure.secure2, FutureId:$scope.myData.FutureId};

		console.log('Sending BNI appli 2', request);

		if( ws.readyState<3 )  {
			$scope.startLoading();
			ws.send(JSON.stringify(request));
		} else 
		{
			console.log("Please restart connection");
		}*/
    };

    //page3
    $scope.doConfirmMtokenBRI = function () {
      request = {
        action: "BRITac",
        password: $scope.briSecure.password,
        mToken: $scope.briSecure.mToken,
        bank: $scope.myData.bank,
        FutureId: $scope.myData.FutureId,
      };

      console.log("Sending BRI tac", request);
      if (ws.readyState < 3) {
        $scope.startLoading();
        ws.send(JSON.stringify(request));
      } else {
        console.log("Please restart connection");
      }
    };

    //page4
    /*$scope.doAccRegisBNI = function(){
    	request = {action:"APPLI2REG", bank:$scope.myData.bank, tac:$scope.myData.BCAAPPLI2REG, FutureId:$scope.myData.FutureId};

		console.log('Sending tac', request);
		if( ws.readyState<3 )  {
			ws.send(JSON.stringify(request));
		} else 
		{
			console.log("Please restart connection");
		}
    }*/

    //--------------

    //-----MANDIRI------

    $scope.mandiri = {
      appli1Challenge: "",
      appli1Token: "",
    };

    //page2
    $scope.doMandiriAppli1 = function () {
      request = {
        action: "MANDIRITac",
        mToken: $scope.mandiri.appli1Token,
        bank: $scope.myData.bank,
        FutureId: $scope.myData.FutureId,
      };

      console.log("Sending MANDIRI tac", request);
      if (ws.readyState < 3) {
        $scope.startLoading();
        ws.send(JSON.stringify(request));
      } else {
        console.log("Please restart connection");
      }
    };
    //--------------

    //-----CIMB------

    $scope.cimb = {
      kodeVerifikasi: "",
    };

    //page2
    $scope.doCimbSubmit = function () {
      request = {
        action: "CIMBTac",
        mToken: $scope.cimb.kodeVerifikasi,
        bank: $scope.myData.bank,
        FutureId: $scope.myData.FutureId,
      };

      console.log("Sending CIMB tac", request);
      if (ws.readyState < 3) {
        $scope.startLoading();
        ws.send(JSON.stringify(request));
      } else {
        console.log("Please restart connection");
      }
    };
    //--------------

    $scope.myData = {};
    $scope.isLoading = false;
    $scope.myData.MerchantCode = "";
    $scope.myData.CustomerCode = "";
    $scope.myData.TransactionId = "";
    $scope.myData.FutureId = "";
    $scope.myData.usr = "";
    $scope.myData.pass = "";
    $scope.myData.amt = "";
    $scope.myData.acc = "";
    $scope.myData.tac = "";
    $scope.myData.ses = "";
    $scope.myData.bank = "";
    $scope.myData.answer = "";
    $scope.myData.secret = "";
    $scope.myData.briPassword = "";
    $scope.myData.briMToken = "";
    $scope.myData.bniSourceAccount = "";
    $scope.msg = "";
    $scope.submittac = 0;
    $scope.stageno = 1;
    $scope.isReadOnly = false;
    $scope.isBusy = false;
    $scope.inputType = "password";
    $scope.errorMessage = "";
    $scope.sourceaccount = 1;
    $scope.accounts = [];
    $scope.enabletimer = false;
    $scope.countdown = 0;
    $scope.progress = 0;
    $scope.progressvalue = 0;
    $scope.reurl = "";
    $scope.question = "";
    $scope.answer = "";
    $scope.stage2secret = 0;

    $scope.failException = function () {
      $("#Exception").css("display", "none");
      $("#overlayY").css("display", "none");
      $("#WaitingAuth").css("display", "none");
      $scope.stageno = 3;

      $scope.isFailed = true;
      $scope.failedMessage = "";

      setTimeout(function () {
        //window.location.replace($scope.getQuery("ResponseURL"));
        window.location = $scope.reurl;
      }, 10000);
    };

    $scope.getProgress = function () {
      return $scope.progressvalue + "%";
    };
    $scope.reurl = "";
    $scope.passwordonoff = function () {
      if ($scope.inputType == "password") {
        $scope.inputType = "text";
      } else {
        $scope.inputType = "password";
      }
    };
    $scope.setBank = function (val) {
      console.log(val);
      $scope.myData.bank = val;
    };

    $scope.setTimerNew = function () {
      if (true == $scope.enabletimer && $scope.countdown > 0) {
        //console.log("Enable Timer "+ $scope.countdown);
        if (2 == $scope.stageno) {
          //	console.log("Count Down");
          $scope.errorMessage =
            "Remaining time : " + $scope.countdown + " second(s)";
          //console.log($scope.errorMessage);
          $scope.countdown = $scope.countdown - 1;
          if ($scope.countdown == 0) {
            $scope.enabletimer = false;
            $scope.countdown = 60;
          }
        }

        $timeout($scope.setTimerNew, 1000);
      }
    };

    $scope.setTimer = function () {
      //console.log("SetTimer");
      if (true == $scope.enabletimer && $scope.countdown > 0) {
        //console.log("Enable Timer "+ $scope.countdown);
        if (2 == $scope.stageno) {
          //	console.log("Count Down");
          $scope.errorMessage =
            "Remaining time : " + $scope.countdown + " second(s)";
          //console.log($scope.errorMessage);
          $scope.countdown = $scope.countdown - 1;
          if ($scope.countdown == 0) {
            $scope.TACTIMEOUT();
            $scope.stageno = 1;
            $scope.enabletimer = false;
            $scope.countdown = 300;
          }
        }
        $timeout($scope.setTimer, 1000);
      }
    };
    $scope.getQuery = function (name, url) {
      if (!url) url = window.location.href;
      name = name.replace(/[\[\]]/g, "\\$&");
      var regex = new RegExp("[?&]" + name + "(=([^&#]*)|&|#|$)"),
        results = regex.exec(url);
      if (!results) return null;
      if (!results[2]) return "";
      return decodeURIComponent(results[2].replace(/\+/g, " "));
    };
    $scope.cp = function () {
      $scope.myData.bank = document.getElementById("Bank").value;
      $scope.myData.amt = document.getElementById("Amount").value;
      $scope.myData.MerchantCode =
        document.getElementById("MerchantCode").value;
      $scope.myData.CustomerCode =
        document.getElementById("CustomerCode").value;
      $scope.myData.TransactionId =
        document.getElementById("TransactionId").value;
      $scope.myData.FutureId = document.getElementById("FutureId").value;
      $scope.reurl = document.getElementById("reurl").value;
      $scope.transaction.transId = $scope.myData.FutureId;
      $scope.transaction.timestamp = document.getElementById("Timestamp").value;
      $scope.transaction.descAcc = document.getElementById("DestAccNo").value;
      //$scope.phytonAccAlias = document.getElementById('PhytonAccAlias').value;
      //$scope.phytonAccName = document.getElementById('PhytonAccName').value;
      //$scope.phytonAccAliasOriginal = document.getElementById('PhytonAccAliasOriginal').value;

      //$scope.url = document.getElementById('PhytonUrl').value;

      $scope.bpay.amount = document.getElementById("Amount").value;
      $scope.bpay.accountid = document.getElementById("AccountId").value;
      $scope.bpay.refno = document.getElementById("Notes2").value;

      $scope.bpay.bankname = document.getElementById("BankName").value;
      $scope.bpay.holdername = document.getElementById("AccountName").value;
      $scope.bpay.accno = $scope.transaction.descAcc;

      var tmp = document.getElementById("SourceAccNo")
        ? document.getElementById("SourceAccNo").value
        : "";
      /*if(tmp.substr(0,1) == "0"){
			tmp = tmp.substr(1);
		}*/
      if (tmp == "") $scope.isAllowChangePhone = true;

      $scope.bpay.fromAccNo = tmp;
      $scope.fromAccNoRaw = tmp;

      if (document.getElementById("SourceAccountOption")) {
        console.log(document.getElementById("SourceAccountOption").value);
        $scope.sourceAccountOption = JSON.parse(
          decodeURIComponent(
            document.getElementById("SourceAccountOption").value
          )
        );
      }

      //$scope.bpay.ifsc = document.getElementById('IFSC').value;
      //$scope.bpay.branch = document.getElementById('Branch').value;

      $scope.bpay.amountText = $scope.showAmountText();

      $scope.$apply();
    };

    $scope.process = function () {
      if (false == $scope.isLoading) {
        $scope.isLoading = true;
        if ($scope.stageno == 1) {
          if (1 == $scope.sourceaccount) {
            $scope.isBusy = true;
            $("#overlayY").css("display", "block");
            $scope.Request();
          } else {
            $scope.isBusy = true;
            $("#overlayY").css("display", "block");
            $scope.SelectAccount();
          }
        } else if ($scope.stageno == 2) {
          $scope.isBusy = true;
          $("#overlayY").css("display", "block");
          if (1 == $scope.stage2secret) {
            $scope.SecretQuestion();
          } else {
            if ($scope.myData.tac.length == 6) {
              var splitChar = $scope.myData.tac.slice(0);
              if (
                !isNaN(Number(splitChar[0])) &&
                !isNaN(Number(splitChar[1])) &&
                !isNaN(Number(splitChar[2])) &&
                !isNaN(Number(splitChar[3])) &&
                !isNaN(Number(splitChar[4])) &&
                !isNaN(Number(splitChar[5]))
              ) {
                $scope.Transfer();
              } else {
                $scope.isBusy = false;
                $scope.isLoading = false;
                $("#overlayY").css("display", "none");
                $("#WaitingAuth").css("display", "none");
                alert("TAC should be number");
              }
            } else {
              $scope.isBusy = false;
              $scope.isLoading = false;
              $("#overlayY").css("display", "none");
              alert("TAC number should be filled with 6 digit number");
            }
          }
        } else if ($scope.stageno == 0) {
          $scope.isBusy = true;
          $("#overlayY").css("display", "block");
          if (1 == $scope.stage2secret) {
            $scope.SecretQuestion();
          } else {
            if ($scope.myData.tac.length == 8) {
              var splitChar = $scope.myData.tac.slice(0);
              if (
                !isNaN(Number(splitChar[0])) &&
                !isNaN(Number(splitChar[1])) &&
                !isNaN(Number(splitChar[2])) &&
                !isNaN(Number(splitChar[3])) &&
                !isNaN(Number(splitChar[4])) &&
                !isNaN(Number(splitChar[5])) &&
                !isNaN(Number(splitChar[6])) &&
                !isNaN(Number(splitChar[7]))
              ) {
                $scope.Transfer();
              } else {
                $scope.isBusy = false;
                $scope.isLoading = false;
                $("#overlayY").css("display", "none");
                $("#WaitingAuth").css("display", "none");
                alert("TAC should be number");
              }
            } else {
              $scope.isBusy = false;
              $scope.isLoading = false;
              $("#overlayY").css("display", "none");
              alert("TAC number should be filled with 8 digit number");
            }
          }
        } else if ($scope.stageno == 4) {
          if ($scope.stage2secret == 1) {
            $scope.isBusy = true;
            $("#overlayY").css("display", "block");
            $scope.briPassToken();
          } else if ($scope.stage2secret == 2) {
            //BCA APPLI 2 REG
            $scope.isBusy = true;
            $("#overlayY").css("display", "block");
            $scope.bcaAppli2Reg();
          }
        } else if ($scope.stageno == 5) {
          if ($scope.stage2secret == 1) {
            $scope.isBusy = true;
            $("#overlayY").css("display", "block");
            $scope.bniAppli2Reg();
          } else {
            $scope.isBusy = true;
            $("#overlayY").css("display", "block");
            $scope.bniAppli2Trx();
          }
        }
      }
    };

    /* GET PORT */
    $scope.getPort = function () {
      $http({
        method: "POST",
        url: webservicesUrl + "/checkLoadBalance.php",
        data: { data: "" },
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        },
      }).then(
        function mySuccess(response) {
          //var data = CRYPTO.decrypt(response.data.data);
          var data = $scope.urlDecode(response.data);
          if (data.status.toLowerCase() == "ok") {
            $scope.port = data.records[0].port;
          } else {
            alert(data.message);
          }
        },
        function myError(response) {
          console.log(response.status);
        }
      );
    };
    //----------

    /* GET EXCEPTION */

    $scope.getException = function (Item) {
      $("#WaitingAuth").css("display", "none");
      $("#Exception").css("display", "block");
      $scope.idException = Item;

      //alert($scope.idException);
      $http({
        method: "POST",
        url: webservicesUrl + "/getException.php",
        data: { data: $scope.idException },
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        },
      }).then(
        function mySuccess(response) {
          //new code bca
          $scope.stopLoading();
          $scope.stopTimer();

          //var data = CRYPTO.decrypt(response.data.data);
          var data = $scope.urlDecode(response.data);
          if (data.status.toLowerCase() == "ok") {
            $scope.titleException = decodeURIComponent(data.records[0].title);
            $scope.notificationException = decodeURIComponent(
              data.records[0].notification
            );

            //---new code exception----
            $scope.failedMessage = $scope.notificationException;
            $scope.isFailed = true;
            setTimeout(function () {
              window.location = $scope.reurl;
            }, 10000);
            //-------------------------
          } else {
            alert(data.message);
          }
        },
        function myError(response) {
          console.log(response.status);
        }
      );
    };
    //----------

    $scope.getHeight = function () {
      return window.innerHeight - 20;
    };

    $scope.init = function () {
      console.log("Init");
      $scope.pageIndex = 1;
      //$scope.getPort();
      $timeout(function () {
        /*if($scope.url == ''){
				$scope.url = "ws://103.75.188.198:1520";				
			}*/

        ws = new WebSocket($scope.url);

        ws.onopen = function () {
          console.log("Socket Opened");

          //----start open web-----
          var request = {
            action: "Start",
            bank: $scope.myData.bank,
            FutureId: $scope.myData.FutureId,
          };
          if (ws.readyState < 3) {
            ws.send(JSON.stringify(request));
          } else {
            console.log("error when start open web");
          }
          //-----------------------
        };

        ws.Exception = function (data) {
          //console.log("Connection is closed...");
          /*console.log('ERROR EXCEPTION');
				console.log(data);
				$id_exception  = JSON.parse(data.messages);
				setTimeout(function() {
					$scope.getException($id_exception);
					ws = new WebSocket($scope.url);
					$scope.errorMessage="Reconnect"; 
					$scope.$apply();
				    }, 2000);
					
				$scope.$apply();
		    	*/

          console.log("Socket Exception : ");
          console.log(data);
        };

        ws.onclose = function () {
          $scope.errorMessage = "Connection is closed ...";
          //$scope.$apply();
          setTimeout(function () {
            ws = new WebSocket($scope.url);
            $scope.errorMessage = "Reconnect";
            $scope.$apply();
          }, 2000);
        };

        ws.onmessage = function (message) {
          console.log("Reply : " + message.data);
          console.log("Reply : " + JSON.stringify(message));
          replyData = JSON.parse(message.data);
          var bank = "";
          if (replyData.action == "Open") {
            if (replyData.messages == "TTAC") {
              $("#WaitingAuth").css("display", "none");
              $scope.myData.tac = "";
              $scope.msg = "Please input your TAC";
              $scope.stageno = 2;
              $scope.enabletimer = true;
              $scope.countdown = 300;
              $scope.progress = 0;
              //$scope.setTimer();
              console.log("Begin timer ");
              $scope.isLoading = false;
              $scope.isBusy = false;
              $("#overlayY").css("display", "none");
            } else if (replyData.messages == "TAC") {
              $("#WaitingAuth").css("display", "none");
              $scope.submittac = 1;
              $scope.myData.tac = "";
              if ($scope.myData.bank == "RHB") {
                $scope.msg = "Please input 2nd TAC ";
              } else {
                $scope.msg = "Please input your TAC to submit transaction";
              }
              $scope.stageno = 2;
              $scope.enabletimer = true;
              $scope.countdown = 300;
              $scope.progress = 0;
              //$scope.setTimer();
              console.log("Begin timer ");
              $scope.isLoading = false;
              $scope.isBusy = false;
              $("#overlayY").css("display", "none");
            } else if (replyData.messages == "Invalid") {
              $("#WaitingAuth").css("display", "none");
              $scope.errorMessage = "Invalid User / password";
              $scope.enabletimer = false;
              $scope.countdown = 0;
              $scope.progress = 0;
              $scope.isLoading = false;
              $scope.isBusy = false;
              $("#overlayY").css("display", "none");
              alert("Invalid User / password");
              console.log("Invalid User / password");
            } else if (replyData.messages == "ACCOUNT") {
              $("#WaitingAuth").css("display", "none");
              $scope.sourceaccount = replyData.source.length;
              $scope.accounts = replyData.source;
              $scope.myData.acc = $scope.accounts[0].id;
              $scope.enabletimer = false;
              //$scope.countdown=0;
              $scope.countdown = 300;
              $scope.progress = 0;
              $scope.isLoading = false;
              $scope.isBusy = false;

              //---new code bni---
              $scope.bniAcc = replyData.source;
              if ($scope.bniAcc.length > 0) {
                $scope.bniSecure.selectedAcc = $scope.bniAcc[0].id;
              }

              $scope.pageIndex = 2;
              $scope.showPass = false;
              $scope.stopLoading();
              //$scope.startTimer();
              if (!$scope.timer.isRunning) $scope.startTimer();
              else $scope.restartTimer();

              $("#overlayY").css("display", "none");
            } else if (replyData.messages == "Invalid Data") {
              $("#WaitingAuth").css("display", "none");
              /*$scope.msg = replyData.messages;
						$scope.progress=0;
						alert (replyData.messages + " / not enough balance");
						$scope.stageno=3;
						$scope.isLoading=false;
						$scope.isBusy=false;
						$('#overlayY').css('display','none');
						setTimeout(function () {
		                                        //window.location.replace($scope.getQuery("ResponseURL"));
		                                        window.location.replace($scope.reurl);
		                                },20000);
										*/
            }
          } else if (replyData.action == "TAC") {
            $("#WaitingAuth").css("display", "none");
            $scope.enabletimer = false;
            $scope.isLoading = false;
            $scope.isBusy = false;
            $("#overlayY").css("display", "none");
            if (replyData.messages == "Transfer Success") {
              $("#WaitingAuth").css("display", "none");
              $scope.msg = "OK";
              $scope.stageno = 3;

              //new code success
              $scope.stopLoading();
              $scope.stopTimer();

              $scope.isSuccess = true;

              setTimeout(function () {
                //window.location.replace($scope.getQuery("ResponseURL"));
                window.location = $scope.reurl;
              }, 10000);
            } else {
              $scope.TACINVALID();
              //	$scope.msg=replyData.messages;
              //	$scope.stageno=3;
              //alert( "Invalid TAC");
              //setTimeout(function () {
              //window.location.replace($scope.getQuery("ResponseURL"));
              //	window.location.replace($scope.reurl);
              //},20000);
            }
          } else if (replyData.action == "APPLI2") {
            console.log("BEGIN APLI 2");

            $scope.stageno = 2;
            console.log($scope.stageno);
            $scope.stage2secret = 0;
            $("#WaitingAuth").css("display", "none");
            $scope.enabletimer = false;
            $scope.isLoading = false;
            $scope.isBusy = false;
            $scope.myData.BCAAPLI = replyData.messages;
            $("#overlayY").css("display", "none");
            $scope.myData.tacbca = replyData.messages;

            //new code bca
            $scope.pageIndex = 2;
            $scope.showPass = false;
            $scope.stopLoading();
            //$scope.startTimer();
            if (!$scope.timer.isRunning) $scope.startTimer();
            else $scope.restartTimer();
          } else if (replyData.action == "APPLI1") {
            console.log("BEGIN APLI 1");

            $scope.stageno = 0;
            console.log($scope.stageno);
            $scope.stage2secret = 2;
            $("#WaitingAuth").css("display", "none");
            $scope.enabletimer = false;
            $scope.isLoading = false;
            $scope.isBusy = false;
            $scope.myData.BCAAPLI = replyData.messages;
            $("#overlayY").css("display", "none");
            $scope.myData.tac = replyData.messages;

            //new code bca
            $scope.pageIndex = 3;
            $scope.showPass = false;
            $scope.stopLoading();
            $scope.restartTimer();
          } else if (
            replyData.action == "PassToken" ||
            replyData.action == "BRITac"
          ) {
            console.log("BEGIN BRI PASSWORD TOKEN");

            $scope.stageno = 4;
            $scope.stage2secret = 1;

            $("#WaitingAuth").css("display", "none");
            $scope.enabletimer = false;
            $scope.isLoading = false;
            $scope.isBusy = false;

            $scope.myData.briPassword = "";
            $scope.myData.briMToken = "";
            $("#overlayY").css("display", "none");

            //---new code bri----

            $scope.pageIndex = 2;
            $scope.showPass = false;
            $scope.stopLoading();

            if (!$scope.timer.isRunning) $scope.startTimer();
            else $scope.restartTimer();
          } else if (replyData.action == "BNIAPPLI2REG") {
            console.log("BEGIN BNI APLI 2 REG");

            $scope.stageno = 5;
            $scope.stage2secret = 1;
            $("#WaitingAuth").css("display", "none");
            $scope.enabletimer = false;
            $scope.isLoading = false;
            $scope.isBusy = false;
            $scope.myData.bniSourceAccount = replyData.account;
            $scope.myData.BNICHALLENGE = replyData.messages;
            $("#overlayY").css("display", "none");
            $scope.myData.BNIAPPLI2REG = "";

            //new code bni
            $scope.pageIndex = 7;
            $scope.showPass = false;
            $scope.stopLoading();

            if (!$scope.timer.isRunning) $scope.startTimer();
            else $scope.restartTimer();
          } else if (replyData.action == "BNIAPPLI2TRX") {
            console.log("BEGIN BNI APLI 2 TRX");

            $scope.stageno = 5;
            $scope.stage2secret = 2;

            $("#WaitingAuth").css("display", "none");
            $scope.enabletimer = false;
            $scope.isLoading = false;
            $scope.isBusy = false;
            $scope.myData.BNICHALLENGE = replyData.messages;
            $("#overlayY").css("display", "none");
            $scope.myData.BNIAPPLI2REG = "";

            //new code bni
            $scope.pageIndex = 3;
            $scope.showPass = false;
            $scope.stopLoading();

            if (!$scope.timer.isRunning) $scope.startTimer();
            else $scope.restartTimer();
          } else if (replyData.action == "BNITACTRX") {
            console.log("BEGIN BNI TAC TRX");

            $scope.stageno = 5;
            $scope.stage2secret = 2;

            $("#WaitingAuth").css("display", "none");
            $scope.enabletimer = false;
            $scope.isLoading = false;
            $scope.isBusy = false;
            //$scope.myData.BNICHALLENGE = replyData.messages;
            $("#overlayY").css("display", "none");
            $scope.myData.BNIAPPLI2REG = "";

            //new code bca
            $scope.pageIndex = 5;
            $scope.showPass = false;
            $scope.stopLoading();

            if (!$scope.timer.isRunning) $scope.startTimer();
            else $scope.restartTimer();
          } else if (replyData.action == "BNITACREG") {
            console.log("BEGIN BNI TAC TRX");

            $scope.stageno = 5;
            $scope.stage2secret = 2;

            $("#WaitingAuth").css("display", "none");
            $scope.enabletimer = false;
            $scope.isLoading = false;
            $scope.isBusy = false;
            //$scope.myData.BNICHALLENGE = replyData.messages;
            $("#overlayY").css("display", "none");
            $scope.myData.BNIAPPLI2REG = "";

            //new code bca
            $scope.pageIndex = 6;
            $scope.showPass = false;
            $scope.stopLoading();

            if (!$scope.timer.isRunning) $scope.startTimer();
            else $scope.restartTimer();
          } else if (replyData.action == "APPLI2REG") {
            /*else if( replyData.action=="BRITac" ) {
					console.log("BEGIN BRI Tac");
					
					$scope.stageno=6;
				
					$('#WaitingAuth').css('display','none');
					$scope.enabletimer = false;
					$scope.isLoading=false;
					$scope.isBusy=false;
					$scope.myData.BNICHALLENGE = replyData.messages;
					$('#overlayY').css('display','none');
					$scope.myData.BNIAPPLI2REG = '';


				}*/
            console.log("BEGIN BCA APPLI 2 REG");

            $scope.stageno = 4;
            $scope.stage2secret = 2;

            $("#WaitingAuth").css("display", "none");
            $scope.enabletimer = false;
            $scope.isLoading = false;
            $scope.isBusy = false;
            $scope.myData.BCACHALLENGE = replyData.messages;
            $("#overlayY").css("display", "none");
            $scope.myData.BCAAPPLI2REG = "";

            $scope.pageIndex = 4;
            $scope.showPass = false;
            $scope.stopLoading();
          } else if (replyData.action == "SecureTAC") {
            $scope.enabletimer = true;
            $scope.countdown = 60;
            //$scope.setTimerNew();
            $("#WaitingAuth").css("display", "block");
            console.log("Begin Secure TAC");
          } else if (replyData.action == "Progress") {
            $scope.enabletimer = false;
            $scope.progress = 1;
            console.log("progress " + replyData.messages);
            $scope.progressvalue = replyData.messages;
          } else if (replyData.action == "SECRET") {
            $("#WaitingAuth").css("display", "none");
            $scope.stage2secret = 1;
            $scope.question = replyData.messages;
            $scope.isBusy = false;
            $scope.isLoading = false;
            $("#overlayY").css("display", "none");
          } else if (replyData.action == "Exception") {
            console.log("Exception ERROR!");
            $scope.getException(replyData.messages);
          } else if (replyData.action == "changeAlias") {
            $scope.phytonAccAlias = replyData.newAlias;
            $scope.phytonAccName = replyData.accName;
            $scope.changeAlias(replyData.newAlias, replyData.accName);
          }
          $scope.$apply();
        };

        console.log(ws.readyState);
      }, 2000);
    };

    $scope.TACINVALID = function () {
      //$scope.sourceaccount=1;
      //$scope.accounts=[];
      $scope.msg = "";
      //$scope.progressvalue=5;
      $scope.enabletimer = false;
      //console.log ('Futureid:'+$scope.myData.FutureId);
      request = {
        action: "TacInvalid",
        bank: $scope.myData.bank,
        FutureId: $scope.myData.FutureId,
      };
      if (ws.readyState < 3) {
        //$scope.getException('20');
        //window.location.replace($scope.reurl);
        //ws.send(JSON.stringify(request));
        //$scope.progress=1;
        //$interval(function(){
        //               $scope.sendACK();
        //              console.log("Send ACK");
        //window.location.replace($scope.reurl);
        //            },60000)
      } else {
        console.log("Please restart connection");
      }
    };

    $scope.TACTIMEOUT = function () {
      console.log("Tac TimeOut");
      $scope.msg = "";
      $scope.enabletimer = false;
      request = {
        action: "TACTimeout",
        bank: $scope.myData.bank,
        FutureId: $scope.myData.FutureId,
      };
      ws.send(JSON.stringify(request));
      if (ws.readyState < 3) {
        console.log("TAC Timeout!");

        ws.send(JSON.stringify(request));
        $scope.progress = 1;

        $scope.isFailed = true;
        $scope.failedMessage = "Transaksi Timeout";

        setTimeout(function () {
          window.location = $scope.reurl;
        }, 10000);

        /*$interval(function(){
				$scope.sendACK();
				console.log("Send ACK");
				//alert("TAC Timeout!");
				//window.location.replace($scope.reurl);				
			},60000)*/
      } else {
        console.log("Please restart connection");
      }
    };

    $scope.Request = function () {
      $scope.sourceaccount = 1;
      $scope.accounts = [];
      $scope.msg = "";
      $scope.progressvalue = 5;
      $scope.enabletimer = false;
      //console.log ('Futureid:'+$scope.myData.FutureId);
      request = {
        action: "Open",
        bank: $scope.myData.bank,
        username: $scope.myData.usr,
        password: $scope.myData.pass,
        FutureId: $scope.myData.FutureId,
      };
      if (ws.readyState < 3) {
        ws.send(JSON.stringify(request));
        $scope.progress = 1;
        $interval(function () {
          $scope.sendACK();
          console.log("Send ACK");
        }, 60000);
      } else {
        console.log("Please restart connection");
      }
    };

    $scope.SecretQuestion = function () {
      $scope.msg = "";
      $scope.enabletimer = false;
      request = {
        action: "SECRET",
        bank: $scope.myData.bank,
        answer: $scope.myData.answer,
        FutureId: $scope.myData.FutureId,
      };
      $scope.progress = 0;
      console.log("Sending SECRET", request);
      if (ws.readyState < 3) {
        ws.send(JSON.stringify(request));
      } else {
        console.log("Please restart connection");
      }
    };

    $scope.Transfer = function () {
      $scope.msg = "";
      $scope.progressvalue = 5;
      $scope.enabletimer = false;
      if (1 == $scope.submittac) {
        request = {
          action: "TAC",
          bank: $scope.myData.bank,
          tac: $scope.myData.tac,
          FutureId: $scope.myData.FutureId,
        };
      } else {
        request = {
          action: "TTAC",
          bank: $scope.myData.bank,
          tac: $scope.myData.tac,
          FutureId: $scope.myData.FutureId,
        };
      }
      if ($scope.myData.bank == "BCA" && $scope.stage2secret == 0) {
        request = {
          action: "APPLI2",
          bank: $scope.myData.bank,
          tac: $scope.myData.tac,
          FutureId: $scope.myData.FutureId,
        };
      } else {
        request = {
          action: "APPLI1",
          bank: $scope.myData.bank,
          tac: $scope.myData.tac,
          FutureId: $scope.myData.FutureId,
        };
      }

      $scope.progress = 0;
      console.log("Sending tac", request);
      if (ws.readyState < 3) {
        ws.send(JSON.stringify(request));
      } else {
        console.log("Please restart connection");
      }
      /*
		if( !$scope.isBusy )
		{
			$scope.isBusy = true;
			$scope.msg ='';
			$http.get('http://'+$location.$$host+'/maybank_tac?tac='+$scope.myData.tac+'&session='+$scope.myData.ses)           
			.success(function(respone) 
			{
				console.log(respone);
				$scope.msg = respone.status.toUpperCase();
				$scope.isBusy = !$scope.isBusy;	
				$scope.stageno++;
			})
			.error(function () 
			{
				$scope.isBusy = !$scope.isBusy;
				alert('Unable to send TAC' );
			});
		}
		*/
    };

    $scope.bcaAppli2Reg = function () {
      request = {
        action: "APPLI2REG",
        bank: $scope.myData.bank,
        tac: $scope.myData.BCAAPPLI2REG,
        FutureId: $scope.myData.FutureId,
      };

      console.log("Sending tac", request);
      if (ws.readyState < 3) {
        ws.send(JSON.stringify(request));
      } else {
        console.log("Please restart connection");
      }
    };

    $scope.bniAppli2Reg = function () {
      request = {
        action: "BNIAPPLI2REG",
        bank: $scope.myData.bank,
        tac: $scope.myData.BNIAPPLI2REG,
        FutureId: $scope.myData.FutureId,
        account: $scope.myData.bniSourceAccount,
      };

      console.log("Sending tac", request);
      if (ws.readyState < 3) {
        ws.send(JSON.stringify(request));
      } else {
        console.log("Please restart connection");
      }
    };

    $scope.bniAppli2Trx = function () {
      request = {
        action: "BNIAPPLI2TRX",
        bank: $scope.myData.bank,
        tac: $scope.myData.BNIAPPLI2REG,
        FutureId: $scope.myData.FutureId,
      };

      console.log("Sending tac", request);
      if (ws.readyState < 3) {
        ws.send(JSON.stringify(request));
      } else {
        console.log("Please restart connection");
      }
    };

    $scope.briPassToken = function () {
      //request = {action:"PassToken", password:$scope.myData.briPassword, token:$scope.myData.briMToken, FutureId:$scope.myData.FutureId};
      request = {
        action: "BRITac",
        password: $scope.myData.briPassword,
        mToken: $scope.myData.briMToken,
        bank: $scope.myData.bank,
        FutureId: $scope.myData.FutureId,
      };

      console.log("Sending tac", request);
      if (ws.readyState < 3) {
        ws.send(JSON.stringify(request));
      } else {
        console.log("Please restart connection");
      }
    };

    $scope.sendACK = function () {
      request = { action: "ACK" };
      if (ws.readyState < 3) {
        ws.send(JSON.stringify(request));
      } else {
        console.log("Please restart connection");
      }
    };

    $scope.SelectAccount = function () {
      console.log("Futureid:" + $scope.myData.FutureId);
      $scope.msg = "";
      $scope.progressvalue = 5;
      $scope.enabletimer = false;
      request = {
        action: "Account",
        bank: $scope.myData.bank,
        account: $scope.myData.acc,
        amount: $scope.myData.amt,
        FutureId: $scope.myData.FutureId,
      };
      if (ws.readyState < 3) {
        ws.send(JSON.stringify(request));
      } else {
        console.log("Please restart connection");
      }
    };

    $scope.cancelOrder = function () {
      $scope.stageno = 3;
      setTimeout(function () {
        //window.location.replace($scope.getQuery("ResponseURL"));
        window.location = $scope.reurl;
      }, 10000);
    };

    /**
     *  update by Rusman
     * 	2021-01-27
     * 	add function change alias bni
     */

    $scope.changeAlias = function (newAlias, accName) {
      $http({
        method: "POST",
        url: webservicesUrl + "/changeAlias.php",
        data: {
          accountNo: $scope.transaction.descAcc,
          newAlias: newAlias,
          accName: accName,
        },
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        },
      }).then(
        function mySuccess(response) {
          if (response.status == "ok") {
            console.log("Change Alias Success");
          } else {
            console.log("Error Change Alias API : " + response.message);
          }
        },
        function myError(response) {
          console.log(response.status);
        }
      );
    };

    $scope.maskMiddle = function (text) {
      if (text.length <= 6) {
        // Not enough characters to mask
        return text;
      }

      const front = text.slice(0, 3);
      const back = text.slice(-3);
      const maskedLength = text.length - 6;
      const masked = "*".repeat(maskedLength);

      return front + masked + back;
    };

    angular.element(document).ready(function () {
      $scope.cp();
      $scope.bpayStartTimer();

      //set height
      // document.getElementById('bpay-container').style.minHeight = screen.height+'px';
    });
  }
);
