// Load environment variables at module level
require('dotenv').config();

const axios = require('axios');
const crypto = require('crypto');
const { logMpesaTransaction, logError } = require('../utils/logger');

class MpesaService {
  constructor() {
    // DEBUG: Log all M-Pesa environment variables
    console.log('🔍 M-PESA DEBUG - Environment Variables:', {
      MPESA_ENV: process.env.MPESA_ENV,
      CONSUMER_KEY: process.env.CONSUMER_KEY ? 'LOADED' : 'MISSING',
      CONSUMER_SECRET: process.env.CONSUMER_SECRET ? 'LOADED' : 'MISSING',
      PASSKEY: process.env.PASSKEY ? 'LOADED' : 'MISSING',
      BUSINESS_SHORT_CODE: process.env.BUSINESS_SHORT_CODE,
      MPESA_CALLBACK_URL: process.env.MPESA_CALLBACK_URL,
      MPESA_TRANSACTION_TYPE: process.env.MPESA_TRANSACTION_TYPE
    });

    this.baseURL = process.env.MPESA_ENV === 'production' 
      ? 'https://api.safaricom.co.ke' 
      : 'https://sandbox.safaricom.co.ke';
    
    this.consumerKey = process.env.CONSUMER_KEY;
    this.consumerSecret = process.env.CONSUMER_SECRET;
    this.passkey = process.env.PASSKEY;
    this.shortcode = process.env.BUSINESS_SHORT_CODE;
    this.callbackURL = process.env.MPESA_CALLBACK_URL || 'https://abc123.ngrok.io/api/mpesa/callback';
    this.transactionType = process.env.MPESA_TRANSACTION_TYPE || 'CustomerPayBillOnline';
    
    this.accessToken = null;
    this.tokenExpiry = null;
  }

  // Get OAuth access token
  async getAccessToken() {
    try {
      // Check if we have a valid token
      if (this.accessToken && this.tokenExpiry && Date.now() < this.tokenExpiry) {
        console.log('🔍 M-PESA DEBUG - Using cached token');
        return this.accessToken;
      }

      console.log('🔍 M-PESA DEBUG - Requesting new access token');
      console.log('🔍 M-PESA DEBUG - Consumer Key:', this.consumerKey ? 'LOADED' : 'MISSING');
      console.log('🔍 M-PESA DEBUG - Consumer Secret:', this.consumerSecret ? 'LOADED' : 'MISSING');
      console.log('🔍 M-PESA DEBUG - Base URL:', this.baseURL);

      if (!this.consumerKey || !this.consumerSecret) {
        console.error('🚨 M-PESA CRITICAL - Missing credentials!');
        throw new Error('M-Pesa credentials are missing from environment variables');
      }

      const auth = Buffer.from(`${this.consumerKey}:${this.consumerSecret}`).toString('base64');
      console.log('🔍 M-PESA DEBUG - Auth string created:', auth.substring(0, 20) + '...');
      
      const response = await axios.get(
        `${this.baseURL}/oauth/v1/generate?grant_type=client_credentials`,
        {
          headers: {
            'Authorization': `Basic ${auth}`,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log('🔍 M-PESA DEBUG - Token response status:', response.status);
      console.log('🔍 M-PESA DEBUG - Token response data:', response.data);

      this.accessToken = response.data.access_token;
      this.tokenExpiry = Date.now() + (response.data.expires_in * 1000) - 60000; // 1 minute buffer

      logMpesaTransaction('TOKEN_REQUEST', 'success', {
        expiresIn: response.data.expires_in
      });

      console.log('🔍 M-PESA DEBUG - Access token obtained successfully');
      return this.accessToken;
    } catch (error) {
      console.error('🚨 M-PESA DEBUG - Token request failed:', error.message);
      console.error('🚨 M-PESA DEBUG - Error details:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        config: {
          url: error.config?.url,
          method: error.config?.method,
          headers: error.config?.headers
        }
      });
      logError(error, { context: 'M-Pesa getAccessToken' });
      throw new Error('Failed to obtain M-Pesa access token');
    }
  }

  // Generate password for STK Push
  generatePassword() {
    const timestamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, -3);
    const passwordString = `${this.shortcode}${this.passkey}${timestamp}`;
    return crypto.createHash('sha256').update(passwordString).digest('hex');
  }

  // Format phone number
  formatPhoneNumber(phone) {
    // Remove all non-digit characters
    let formattedPhone = phone.replace(/\D/g, '');
    
    // Remove leading 254 if present and add it back
    if (formattedPhone.startsWith('254')) {
      formattedPhone = formattedPhone.substring(3);
    }
    
    // Remove leading 0 if present
    if (formattedPhone.startsWith('0')) {
      formattedPhone = formattedPhone.substring(1);
    }
    
    // Add 254 prefix
    return `254${formattedPhone}`;
  }

  // Initiate STK Push
  async initiateSTKPush(paymentData) {
    try {
      const token = await this.getAccessToken();
      const password = this.generatePassword();
      const timestamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, -3);

      const requestBody = {
        BusinessShortCode: this.shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: this.transactionType,
        Amount: paymentData.amount,
        PartyA: this.formatPhoneNumber(paymentData.phoneNumber),
        PartyB: this.shortcode,
        PhoneNumber: this.formatPhoneNumber(paymentData.phoneNumber),
        CallBackURL: this.callbackURL,
        AccountReference: paymentData.accountReference || paymentData.transactionId,
        TransactionDesc: paymentData.description || 'MamaCare Payment'
      };

      const response = await axios.post(
        `${this.baseURL}/mpesa/stkpush/v1/processrequest`,
        requestBody,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      logMpesaTransaction(paymentData.transactionId, 'STK_PUSH_INITIATED', {
        checkoutRequestID: response.data.CheckoutRequestID,
        merchantRequestID: response.data.MerchantRequestID,
        amount: paymentData.amount,
        phoneNumber: paymentData.phoneNumber
      });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logError(error, { context: 'M-Pesa STK Push', paymentData });
      throw new Error(`STK Push failed: ${error.response?.data?.errorMessage || error.message}`);
    }
  }

  // Query transaction status
  async queryTransactionStatus(checkoutRequestID) {
    try {
      const token = await this.getAccessToken();
      const password = this.generatePassword();
      const timestamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, -3);

      const requestBody = {
        BusinessShortCode: this.shortcode,
        Password: password,
        Timestamp: timestamp,
        CheckoutRequestID: checkoutRequestID
      };

      const response = await axios.post(
        `${this.baseURL}/mpesa/stkpushquery/v1/query`,
        requestBody,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      logMpesaTransaction(checkoutRequestID, 'STATUS_QUERY', {
        resultCode: response.data.ResultCode,
        resultDesc: response.data.ResultDesc
      });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logError(error, { context: 'M-Pesa Query Status', checkoutRequestID });
      throw new Error(`Transaction status query failed: ${error.response?.data?.errorMessage || error.message}`);
    }
  }

  // Process callback from M-Pesa
  processCallback(callbackData) {
    try {
      const { Body } = callbackData;
      const { stkCallback } = Body;
      
      const transactionData = {
        MerchantRequestID: stkCallback.MerchantRequestID,
        CheckoutRequestID: stkCallback.CheckoutRequestID,
        ResultCode: stkCallback.ResultCode,
        ResultDesc: stkCallback.ResultDesc,
        Amount: 0,
        MpesaReceiptNumber: null,
        TransactionDate: null
      };

      if (stkCallback.ResultCode === 0) {
        // Successful transaction
        const callbackMetadata = stkCallback.CallbackMetadata.Item;
        
        callbackMetadata.forEach(item => {
          switch (item.Name) {
            case 'Amount':
              transactionData.Amount = item.Value;
              break;
            case 'MpesaReceiptNumber':
              transactionData.MpesaReceiptNumber = item.Value;
              break;
            case 'TransactionDate':
              transactionData.TransactionDate = item.Value;
              break;
            case 'PhoneNumber':
              transactionData.PhoneNumber = item.Value;
              break;
          }
        });

        logMpesaTransaction(stkCallback.CheckoutRequestID, 'PAYMENT_SUCCESS', transactionData);
      } else {
        logMpesaTransaction(stkCallback.CheckoutRequestID, 'PAYMENT_FAILED', {
          resultCode: stkCallback.ResultCode,
          resultDesc: stkCallback.ResultDesc
        });
      }

      return {
        success: true,
        data: transactionData
      };
    } catch (error) {
      logError(error, { context: 'M-Pesa Callback Processing', callbackData });
      throw new Error('Failed to process M-Pesa callback');
    }
  }

  // Reverse a transaction
  async reverseTransaction(reversalData) {
    try {
      const token = await this.getAccessToken();
      const password = this.generatePassword();
      const timestamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, -3);

      const requestBody = {
        Initiator: process.env.MPESA_INITIATOR,
        SecurityCredential: process.env.MPESA_SECURITY_CREDENTIAL,
        CommandID: 'TransactionReversal',
        TransactionID: reversalData.transactionId,
        Amount: reversalData.amount,
        ReceiverParty: this.shortcode,
        RecieverIdentifierType: '11',
        ResultURL: `${this.callbackURL}/api/mpesa/reversal-callback`,
        QueueTimeOutURL: `${this.callbackURL}/api/mpesa/reversal-timeout`,
        Remarks: reversalData.remarks || 'Transaction reversal',
        Occasion: reversalData.occasion || 'Reversal'
      };

      const response = await axios.post(
        `${this.baseURL}/mpesa/reversal/v1/request`,
        requestBody,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      logMpesaTransaction(reversalData.transactionId, 'REVERSAL_INITIATED', {
        amount: reversalData.amount,
        remarks: reversalData.remarks
      });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logError(error, { context: 'M-Pesa Transaction Reversal', reversalData });
      throw new Error(`Transaction reversal failed: ${error.response?.data?.errorMessage || error.message}`);
    }
  }

  // Get account balance
  async getAccountBalance() {
    try {
      const token = await this.getAccessToken();
      const password = this.generatePassword();
      const timestamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, -3);

      const requestBody = {
        Initiator: process.env.MPESA_INITIATOR,
        SecurityCredential: process.env.MPESA_SECURITY_CREDENTIAL,
        CommandID: 'AccountBalance',
        PartyA: this.shortcode,
        IdentifierType: '4',
        Remarks: 'Account balance check',
        QueueTimeOutURL: `${this.callbackURL}/api/mpesa/balance-timeout`,
        ResultURL: `${this.callbackURL}/api/mpesa/balance-result`
      };

      const response = await axios.post(
        `${this.baseURL}/mpesa/accountbalance/v1/query`,
        requestBody,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      logMpesaTransaction('BALANCE_CHECK', 'success', {
        shortcode: this.shortcode
      });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      logError(error, { context: 'M-Pesa Account Balance' });
      throw new Error(`Account balance check failed: ${error.response?.data?.errorMessage || error.message}`);
    }
  }

  // Validate phone number
  validatePhoneNumber(phone) {
    // Remove all non-digit characters first
    const cleanPhone = phone.replace(/\D/g, '');
    
    // Accept multiple formats: 2547XXXXXXXX, 07XXXXXXXX, +2547XXXXXXXX, 7XXXXXXXX
    const regex = /^(\+?254|0)?7\d{8}$/;
    return regex.test(cleanPhone);
  }

  // Validate amount
  validateAmount(amount) {
    return amount && amount > 0 && amount <= 70000; // M-Pesa limit
  }
}

// Create and export service instance
const mpesaServiceInstance = new MpesaService();

// Export the service instance with all methods accessible
module.exports = mpesaServiceInstance;
