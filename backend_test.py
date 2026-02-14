#!/usr/bin/env python3
"""
Backend API Testing for Negative Certainty Trading System
Tests all endpoints and core functionality
"""
import requests
import sys
import json
from datetime import datetime, timezone
import time

class NegativeCertaintyAPITester:
    def __init__(self, base_url="https://no-certainty.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.session_token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = {}

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint.lstrip('/')}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.session_token:
            test_headers['Authorization'] = f'Bearer {self.session_token}'
        
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, params=params, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, params=params, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, params=params, timeout=30)
            else:
                print(f"❌ Unsupported method: {method}")
                return False, {}

            print(f"   Status: {response.status_code}")
            
            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    self.test_results[name] = {"status": "passed", "data": response_data}
                    return True, response_data
                except:
                    self.test_results[name] = {"status": "passed", "data": {}}
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                    self.test_results[name] = {"status": "failed", "error": error_data}
                except:
                    print(f"   Error: {response.text}")
                    self.test_results[name] = {"status": "failed", "error": response.text}
                return False, {}

        except requests.exceptions.RequestException as e:
            print(f"❌ Failed - Network Error: {str(e)}")
            self.test_results[name] = {"status": "failed", "error": str(e)}
            return False, {}

    def test_health_endpoints(self):
        """Test basic health endpoints"""
        print("\n" + "="*60)
        print("TESTING HEALTH ENDPOINTS")
        print("="*60)
        
        # Test root endpoint
        self.run_test("API Root", "GET", "/", 200)
        
        # Test health endpoint
        self.run_test("Health Check", "GET", "/health", 200)

    def create_test_user_session(self):
        """Create a test user and session for authentication"""
        print("\n" + "="*60)
        print("SETTING UP TEST USER & SESSION")
        print("="*60)
        
        # Use the session token created via MongoDB setup
        self.session_token = "test_opt_session_1771055898879"
        self.user_id = "test-user-1771055898879"
        
        # Test the auth endpoint to verify the session works
        success, user_data = self.run_test("Test Auth", "GET", "/auth/me", 200)
        
        if success:
            print(f"✅ Authentication successful for user: {user_data.get('name', 'Unknown')}")
            return True
        else:
            print("❌ Authentication failed - session token may be invalid")
            self.session_token = None
            return False

    def test_markets_endpoints(self):
        """Test market-related endpoints"""
        print("\n" + "="*60)
        print("TESTING MARKETS ENDPOINTS")
        print("="*60)
        
        # Test get markets
        success, markets_data = self.run_test(
            "Get Markets", "GET", "/markets", 200,
            params={"limit": 10, "max_yes_price": 0.05, "min_liquidity": 1000}
        )
        
        if success and markets_data.get('markets'):
            market_id = markets_data['markets'][0]['market_id']
            print(f"   Found {len(markets_data['markets'])} markets")
            
            # Test get specific market detail
            self.run_test(
                "Get Market Detail", "GET", f"/markets/{market_id}", 200
            )
        else:
            print("   No markets found for detailed testing")

    def test_portfolio_endpoints(self):
        """Test portfolio-related endpoints"""
        print("\n" + "="*60)
        print("TESTING PORTFOLIO ENDPOINTS")
        print("="*60)
        
        # Test get portfolio
        self.run_test("Get Portfolio", "GET", "/portfolio", 200)
        
        # Test get positions
        self.run_test("Get Positions", "GET", "/positions", 200)
        
        # Test get performance
        self.run_test("Get Performance", "GET", "/performance", 200)

    def test_settings_endpoints(self):
        """Test settings endpoints"""
        print("\n" + "="*60)
        print("TESTING SETTINGS ENDPOINTS")
        print("="*60)
        
        # Test get settings
        self.run_test("Get Settings", "GET", "/settings", 200)
        
        # Test update theme
        self.run_test(
            "Update Theme", "PUT", "/settings/theme", 200, 
            params={"theme": "dark"}
        )

    def test_risk_endpoints(self):
        """Test risk management endpoints"""
        print("\n" + "="*60)
        print("TESTING RISK ENDPOINTS")
        print("="*60)
        
        # Test risk health
        self.run_test("Get Risk Health", "GET", "/risk/health", 200)
        
        # Test kill switch (try to toggle)
        self.run_test(
            "Toggle Kill Switch", "POST", "/risk/kill-switch", 200,
            params={"enabled": False}
        )

    def test_daily_plan_endpoint(self):
        """Test daily plan endpoint"""
        print("\n" + "="*60)
        print("TESTING DAILY PLAN ENDPOINT")
        print("="*60)
        
        self.run_test("Get Daily Plan", "GET", "/daily-plan", 200)

    def test_backtest_endpoints(self):
        """Test backtesting endpoints"""
        print("\n" + "="*60)
        print("TESTING BACKTEST ENDPOINTS")
        print("="*60)
        
        # Test run backtest (this might take time)
        print("⏱️  Note: Backtest may take 10-30 seconds...")
        self.run_test(
            "Run Backtest", "POST", "/backtest/run", 200,
            params={"days": 30, "initial_capital": 10000}
        )
        
        # Test get optimization results
        print("⏱️  Note: Optimization may take 15-60 seconds...")
        self.run_test("Get Optimization", "GET", "/backtest/optimize", 200)

    def test_without_auth(self):
        """Test endpoints that should work without authentication"""
        print("\n" + "="*60)
        print("TESTING WITHOUT AUTHENTICATION")
        print("="*60)
        
        # Temporarily clear session
        temp_session = self.session_token
        self.session_token = None
        
        # Test health endpoints (should work)
        self.run_test("Health (No Auth)", "GET", "/health", 200)
        self.run_test("Root (No Auth)", "GET", "/", 200)
        
        # Test protected endpoint (should fail)
        self.run_test("Markets (No Auth)", "GET", "/markets", 401)
        
        # Restore session
        self.session_token = temp_session

    def test_narrative_risk(self):
        """Test AI narrative risk analysis"""
        print("\n" + "="*60)
        print("TESTING NARRATIVE RISK ANALYSIS")
        print("="*60)
        
        # We need a market ID for this test - skip if no markets available
        # This would be tested if we had markets from the markets endpoint
        print("⚠️  Note: Narrative risk testing requires valid market ID")
        print("   This would be tested with actual market data")

    def test_ticket_operations(self):
        """Test trade ticket operations"""
        print("\n" + "="*60)
        print("TESTING TICKET OPERATIONS")
        print("="*60)
        
        # Test get tickets
        self.run_test("Get Tickets", "GET", "/tickets", 200)
        
        # Note: Creating tickets requires valid market IDs which we'd get from markets endpoint
        print("⚠️  Note: Ticket creation requires valid market ID from markets")

    def test_daily_picks_endpoints(self):
        """Test daily picks endpoints with different timeframes"""
        print("\n" + "="*60)
        print("TESTING DAILY PICKS ENDPOINTS")
        print("="*60)
        
        # Test different timeframes
        timeframes = ["today", "tomorrow", "week", "month"]
        for timeframe in timeframes:
            self.run_test(
                f"Daily Picks - {timeframe}", "GET", "/daily-picks", 200,
                params={"timeframe": timeframe, "top_n": 5}
            )
        
        # Test custom timeframe
        self.run_test(
            "Daily Picks - Custom", "GET", "/daily-picks", 200,
            params={"timeframe": "custom", "min_days": 0, "max_days": 7, "top_n": 5}
        )

    def test_calculator_endpoint(self):
        """Test profit calculator endpoint"""
        print("\n" + "="*60)
        print("TESTING CALCULATOR ENDPOINT")
        print("="*60)
        
        # Test calculator with valid parameters
        self.run_test(
            "Calculator - Valid Params", "GET", "/calculator", 200,
            params={
                "stake": 100,
                "no_price": 0.95,
                "model_prob_no": 0.98
            }
        )
        
        # Test calculator with different stake amounts
        for stake in [50, 100, 200, 500]:
            self.run_test(
                f"Calculator - Stake €{stake}", "GET", "/calculator", 200,
                params={
                    "stake": stake,
                    "no_price": 0.92,
                    "model_prob_no": 0.97
                }
            )

    def test_history_endpoints(self):
        """Test bet history endpoints"""
        print("\n" + "="*60)
        print("TESTING HISTORY ENDPOINTS")
        print("="*60)
        
        # Test get history
        self.run_test("Get History", "GET", "/history", 200)
        
        # Test history with status filter
        for status in ["pending", "won", "lost"]:
            self.run_test(
                f"History - {status}", "GET", "/history", 200,
                params={"status": status}
            )
        
        # Test history stats
        self.run_test("History Stats", "GET", "/history/stats", 200)
        
        # Test history stats with different days
        self.run_test(
            "History Stats - 7 days", "GET", "/history/stats", 200,
            params={"days": 7}
        )
        
        # Test record bet (requires market ID - we'll use a test one)
        print("⚠️  Note: Recording bet requires valid market ID")
        
    def test_wallet_integration_data(self):
        """Test that wallet-related functionality doesn't break API calls"""
        print("\n" + "="*60)
        print("TESTING WALLET INTEGRATION COMPATIBILITY")
        print("="*60)
        
        # The wallet functionality is frontend-only, but ensure APIs still work
        # Test that portfolio still works (wallet connect doesn't affect backend)
        self.run_test("Portfolio with Wallet Integration", "GET", "/portfolio", 200)

def main():
    print("🚀 NEGATIVE CERTAINTY TRADING SYSTEM - API TESTING")
    print("="*80)
    
    # Initialize tester with the correct URL from environment
    tester = NegativeCertaintyAPITester("https://no-certainty.preview.emergentagent.com")
    
    # Run tests in logical order
    try:
        # 1. Test basic health endpoints first
        tester.test_health_endpoints()
        
        # 2. Test without authentication
        tester.test_without_auth()
        
        # 3. Set up test user with real authentication
        auth_success = tester.create_test_user_session()
        
        if auth_success:
            # Run authenticated tests
            tester.test_markets_endpoints()
            tester.test_portfolio_endpoints()
            tester.test_settings_endpoints()
            tester.test_risk_endpoints()
            tester.test_daily_plan_endpoint()
            tester.test_ticket_operations()
            
            # Test new features specifically
            tester.test_daily_picks_endpoints()
            tester.test_calculator_endpoint()
            tester.test_history_endpoints()
            tester.test_wallet_integration_data()
            
            # Test slower endpoints last
            tester.test_backtest_endpoints()
        else:
            print("\n⚠️  Skipping authenticated tests due to auth failure")
            print("   Use /app/auth_testing.md to set up proper test user")
        
    except KeyboardInterrupt:
        print("\n\n⚠️  Testing interrupted by user")
    except Exception as e:
        print(f"\n\n❌ Unexpected error during testing: {e}")
    
    # Print final results
    print("\n\n" + "="*80)
    print("📊 FINAL TEST RESULTS")
    print("="*80)
    print(f"Total tests run: {tester.tests_run}")
    print(f"Tests passed: {tester.tests_passed}")
    print(f"Tests failed: {tester.tests_run - tester.tests_passed}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%" if tester.tests_run > 0 else "No tests run")
    
    # Detailed results
    print("\n📋 DETAILED RESULTS:")
    for test_name, result in tester.test_results.items():
        status_icon = "✅" if result["status"] == "passed" else "❌"
        print(f"   {status_icon} {test_name}: {result['status']}")
        if result["status"] == "failed" and "error" in result:
            print(f"      Error: {result['error']}")
    
    # Return appropriate exit code
    if tester.tests_passed == tester.tests_run and tester.tests_run > 0:
        print(f"\n🎉 All tests passed!")
        return 0
    elif tester.tests_passed > 0:
        print(f"\n⚠️  Some tests passed, some failed")
        return 1
    else:
        print(f"\n❌ All tests failed or no tests run")
        return 1

if __name__ == "__main__":
    sys.exit(main())