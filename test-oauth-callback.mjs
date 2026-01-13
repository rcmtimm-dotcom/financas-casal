#!/usr/bin/env node

// Script para testar o callback de OAuth sem consumir créditos
// Este script simula o que acontece quando o usuário faz login

import axios from 'axios';

const BASE_URL = 'http://localhost:3000';
const code = 'test_code_12345';
const redirectUri = 'https://finanasapp-jhsffzkp.manus.space/api/oauth/callback';
const state = Buffer.from(redirectUri).toString('base64');

console.log('[TEST] Iniciando teste de OAuth callback...');
console.log('[TEST] BASE_URL:', BASE_URL);
console.log('[TEST] code:', code);
console.log('[TEST] redirectUri:', redirectUri);
console.log('[TEST] state (base64):', state);

try {
  const url = `${BASE_URL}/api/oauth/callback?code=${code}&state=${state}`;
  console.log('[TEST] URL:', url);
  
  const response = await axios.get(url, {
    maxRedirects: 0,
    validateStatus: () => true // Aceitar qualquer status code
  });
  
  console.log('[TEST] Status:', response.status);
  console.log('[TEST] Headers:', response.headers);
  console.log('[TEST] Data:', response.data);
  
  if (response.status === 500) {
    console.error('[TEST] ERRO 500! Verifique os logs do servidor');
  } else if (response.status === 302) {
    console.log('[TEST] Redirecionamento bem-sucedido para:', response.headers.location);
  }
} catch (error) {
  console.error('[TEST] Erro na requisição:', error.message);
  if (error.response) {
    console.error('[TEST] Response status:', error.response.status);
    console.error('[TEST] Response data:', error.response.data);
  }
}
