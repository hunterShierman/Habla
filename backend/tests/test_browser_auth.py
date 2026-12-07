"""Exercise Habla's email confirmation and password login with local Supabase."""

import os
import re
from html.parser import HTMLParser
from time import monotonic, sleep
from urllib.parse import urlsplit
from uuid import uuid4

import httpx
import pytest

pytestmark = pytest.mark.browser


class EmailLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []

    def handle_starttag(self, tag, attrs):
        href = dict(attrs).get("href")
        if tag == "a" and href:
            self.links.append(href)


def confirmation_link(mailpit_url, email, supabase_url):
    deadline = monotonic() + 20
    with httpx.Client(base_url=mailpit_url, timeout=3) as inbox:
        while monotonic() < deadline:
            messages = inbox.get("/api/v1/messages").raise_for_status().json()["messages"] or []
            for message in messages:
                if not any(recipient["Address"] == email for recipient in message["To"]):
                    continue
                detail = inbox.get(f"/api/v1/message/{message['ID']}").raise_for_status().json()
                links = EmailLinks()
                links.feed(detail.get("HTML") or "")
                for link in links.links:
                    if link.startswith(f"{supabase_url}/auth/v1/verify?"):
                        return link
            sleep(0.25)
    pytest.fail("Mailpit did not receive a Supabase confirmation link for the new test account.")


def test_signup_confirmation_signout_and_password_login():
    app_url = os.getenv("HABLA_BROWSER_APP_URL")
    if not app_url:
        pytest.skip("Set HABLA_BROWSER_APP_URL to run against local Habla and Supabase.")
    app_url = app_url.rstrip("/")
    supabase_url = os.getenv("HABLA_BROWSER_SUPABASE_URL", "http://127.0.0.1:54321").rstrip("/")
    mailpit_url = os.getenv("HABLA_BROWSER_MAILPIT_URL", "http://127.0.0.1:54324").rstrip("/")
    for url in (app_url, supabase_url, mailpit_url):
        parsed = urlsplit(url)
        if parsed.scheme not in ("http", "https") or parsed.hostname not in ("localhost", "127.0.0.1", "::1"):
            pytest.fail("Browser auth tests require loopback URLs for Habla, Supabase, and Mailpit.")

    try:
        from playwright.sync_api import expect, sync_playwright
    except ImportError:
        pytest.fail("Install Habla's browser test dependencies before running this test.")

    email = f"habla-browser-{uuid4().hex}@example.com"
    password = f"Habla!{uuid4().hex}"
    with sync_playwright() as playwright, playwright.chromium.launch() as browser:
        page = browser.new_page()

        def local_signup_only(route):
            if route.request.url == f"{supabase_url}/auth/v1/signup" or route.request.url.startswith(
                f"{supabase_url}/auth/v1/signup?"
            ):
                route.continue_()
            else:
                route.abort()

        page.route(re.compile(r"/auth/v1/signup(?:\?|$)"), local_signup_only)
        page.goto(f"{app_url}/dashboard")
        expect(page).to_have_url(f"{app_url}/login")
        page.get_by_role("button", name="Sign up", exact=True).click()
        page.get_by_label("Email", exact=True).fill(email)
        page.get_by_label("Password", exact=True).fill(password)
        page.get_by_role("button", name="Create account", exact=True).click()
        expect(page.get_by_text("Check your email for a confirmation link.", exact=False)).to_be_visible()

        page.goto(confirmation_link(mailpit_url, email, supabase_url))
        expect(page).to_have_url(f"{app_url}/dashboard")
        page.goto(f"{app_url}/profile")
        expect(page.get_by_role("heading", name="Your Profile")).to_be_visible()
        expect(page.get_by_text(email, exact=True)).to_be_visible()

        page.get_by_role("button", name="Sign out", exact=True).click()
        expect(page).to_have_url(f"{app_url}/login")
        page.goto(f"{app_url}/profile")
        expect(page).to_have_url(f"{app_url}/login")

        page.get_by_label("Email", exact=True).fill(email)
        page.get_by_label("Password", exact=True).fill(password)
        page.get_by_role("button", name="Sign in", exact=True).click()
        expect(page).to_have_url(f"{app_url}/dashboard")
        page.goto(f"{app_url}/profile")
        expect(page.get_by_text(email, exact=True)).to_be_visible()
