import allure
import pytest

from config.settings import settings
from core.driver_factory import DriverFactory
from pages.class_attribute_page import ClassAttributePage
from pages.dynamic_id_page import DynamicIdPage
from pages.text_input_page import TextInputPage


@pytest.fixture
def driver():
    drv = DriverFactory.create(settings.browser, settings.headless)
    yield drv
    drv.quit()


@pytest.fixture
def dynamic_id_page(driver):
    return DynamicIdPage(driver)


@pytest.fixture
def class_attr_page(driver):
    return ClassAttributePage(driver)


@pytest.fixture
def text_input_page(driver):
    return TextInputPage(driver)


@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_makereport(item, call):
    """При падении теста прикладываем к Allure-отчёту скриншот, URL и исходник страницы."""
    outcome = yield
    rep = outcome.get_result()
    drv = item.funcargs.get("driver")
    if rep.when == "call" and rep.failed and drv:
        try:
            allure.attach(drv.get_screenshot_as_png(), "Скриншот",
                          allure.attachment_type.PNG)
            allure.attach(f"{drv.current_url}\n{drv.title}", "URL и заголовок",
                          allure.attachment_type.TEXT)
            allure.attach(drv.page_source, "HTML страницы",
                          allure.attachment_type.HTML)
        except Exception:  # браузер мог уже закрыться
            pass
