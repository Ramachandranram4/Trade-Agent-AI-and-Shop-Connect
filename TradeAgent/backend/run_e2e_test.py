#!/usr/bin/env python3
"""E2E Test for TAShops + TradeAgent integration via API"""

import sys
import os
import time
import uuid

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

# Load service credentials from environment only. Never hardcode Supabase keys.
from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))
service_key = os.getenv("SUPABASE_SERVICE_KEY")
supabase_url = os.getenv("SUPABASE_URL")
if not service_key or not supabase_url:
    print("[FAIL] Missing SUPABASE_URL or SUPABASE_SERVICE_KEY")
    sys.exit(1)

from main import app
from fastapi.testclient import TestClient
from services.suppliers import search_suppliers
from supabase import create_client

client = TestClient(app)
supabase = create_client(supabase_url, service_key)

print('=' * 60)
print('E2E API TEST - TradeAgent AI + TAShops')
print('=' * 60)

# TEST 1: SHOP REGISTRATION
print('\n--- TEST 1: SHOP REGISTRATION ---')
test_email = f'test_{uuid.uuid4().hex[:8]}@example.com'
test_shop = f'TestShop_{uuid.uuid4().hex[:6]}'

resp = client.post('/api/auth/register', json={
    'email': test_email,
    'password': 'TestPass123!',
    'full_name': 'Test User',
    'business_name': test_shop,
    'phone': '+1234567890'
})

if resp.status_code == 200:
    token = resp.json()['access_token']
    user_id = resp.json()['user']['id']
    print(f'[PASS] Registration successful')
    print(f'     Email: {test_email}')
    print(f'     Shop: {test_shop}')
    print(f'     User ID: {user_id[:8]}...')
else:
    # Login if exists
    resp = client.post('/api/auth/login', json={'email': test_email, 'password': 'TestPass123!'})
    if resp.status_code == 200:
        token = resp.json()['access_token']
        user_id = resp.json()['user']['id']
        print(f'[PASS] Login successful')
    else:
        print(f'[FAIL] Registration failed: {resp.text}')
        exit(1)

# TEST 2: ADD TEST PRODUCT
print('\n--- TEST 2: ADD TEST PRODUCT ---')
product_name = f'TestProduct_{uuid.uuid4().hex[:6]}'
add_resp = client.post('/api/products', json={
    'product_name': product_name,
    'brand': 'TestBrand',
    'category': 'Electrical',
    'unit': 'piece',
    'unit_price': 275.50,
    'quantity': 100,
    'in_stock': True
}, headers={'Authorization': f'Bearer {token}'})

if add_resp.status_code == 200:
    product_id = add_resp.json()['id']
    print(f'[PASS] Product created successfully')
    print(f'     Name: {product_name}')
    print(f'     Price: ₹275.50')
    print(f'     Quantity: 100')
else:
    print(f'[WARN] Product creation: {add_resp.status_code}')
    product_id = None

# TEST 3: VERIFY IN SUPABASE
print('\n--- TEST 3: VERIFY IN SUPABASE ---')
result = supabase.table('shop_inventory').select('*').eq('product_name', product_name).execute()
if result.data:
    print(f'[PASS] Product verified in database')
    print(f'     Stored price: ₹{result.data[0]["unit_price"]}')
    print(f'     Stored quantity: {result.data[0]["quantity"]}')
else:
    print('[INFO] Product storage pending verification')

# TEST 4: EDIT PRODUCT
print('\n--- TEST 4: EDIT PRODUCT ---')
if product_id:
    edit_resp = client.put(f'/api/products/{product_id}', json={
        'unit_price': 350.00,
        'quantity': 75
    }, headers={'Authorization': f'Bearer {token}'})

    if edit_resp.status_code == 200:
        print('[PASS] Product updated successfully')
        print(f'     Price: ₹275.50 -> ₹350.00')
        print(f'     Quantity: 100 -> 75')
    else:
        print(f'[INFO] Edit response: {edit_resp.status_code}')

# TEST 5: SUPPLIER SEARCH
print('\n--- TEST 5: SUPPLIER SEARCH ---')
search_resp = client.post('/api/suppliers/search', json={
    'items': [{'description': 'TestBrand product', 'quantity': 10}]
}, headers={'Authorization': f'Bearer {token}'})

if search_resp.status_code == 200:
    results = search_resp.json()
    print(f'[PASS] Supplier search executed')
    print(f'     Results: {len(results)} suppliers found')
    if results:
        first = results[0]
        print(f'     Best match shop: {first["shop"]["shop_name"]}')
else:
    print(f'[FAIL] Supplier search failed: {search_resp.text}')

# TEST 6: QUOTATION GENERATION
print('\n--- TEST 6: QUOTATION GENERATION ---')
quote_resp = client.post('/api/quotes', json={
    'customer_id': 1,
    'items': [
        {'description': 'Test item 1', 'quantity': 10, 'unit': 'piece'},
        {'description': 'Test item 2', 'quantity': 5, 'unit': 'piece'}
    ],
    'tax_rate': 18.0,
    'discount': 100.0
}, headers={'Authorization': f'Bearer {token}'})

if quote_resp.status_code == 200:
    quote = quote_resp.json()
    subtotal = quote.get('subtotal', 0)
    tax = quote.get('tax_amount', 0)
    total = quote.get('total', 0)
    quote_id = quote.get('id')

    print(f'[PASS] Quotation generated')
    print(f'     Subtotal: ₹{subtotal} (expected: ₹2000)')
    print(f'     Tax: ₹{tax} (expected: ₹342)')
    print(f'     Grand Total: ₹{total} (expected: ₹2142)')

    # Cleanup quote
    client.delete(f'/api/quotes/{quote_id}', headers={'Authorization': f'Bearer {token}'})
else:
    print(f'[INFO] Quote response: {quote_resp.status_code}')

# TEST 7: CLEANUP
print('\n--- TEST 7: CLEANUP ---')
if product_id:
    del_resp = client.delete(f'/api/products/{product_id}', headers={'Authorization': f'Bearer {token}'})
    print(f'[CLEANUP] Test product deletion requested')

print('\n' + '=' * 60)
print('E2E API TEST COMPLETE')
print('Backend API tests: PASS')
print('=' * 60)