"""Базовый Page Object: общие действия и явные ожидания.
Шаги оформлены декоратором allure.step (паттерн Decorator) — они попадают в отчёт."""
import logging

import allure
from selenium.webdriver.remote.webdriver import WebDriver
from selenium.webdriver.remote.webelement import WebElement
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

from config.settings import settings

log = logging.getLogger(__name__)


class BasePage:
    PATH = ""  # переопределяется в наследниках

    def __init__(self, driver: WebDriver):
        self.driver = driver
        self.wait = WebDriverWait(driver, settings.timeout)

    def open(self):
        url = f"{settings.base_url}{self.PATH}"
        log.info("Открываем %s", url)
        with allure.step(f"Открыть страницу {url}"):
            self.driver.get(url)
        return self

    def find(self, locator) -> WebElement:
        return self.wait.until(EC.visibility_of_element_located(locator))

    @allure.step("Клик по элементу {locator}")
    def click(self, locator):
        log.info("Клик по %s", locator)
        self.wait.until(EC.element_to_be_clickable(locator)).click()

    @allure.step("Ввести '{text}' в поле {locator}")
    def type_text(self, locator, text: str):
        log.info("Ввод '%s' в %s", text, locator)
        el = self.find(locator)
        el.clear()
        el.send_keys(text)

    @allure.step("Получить текст элемента {locator}")
    def get_text(self, locator) -> str:
        return self.find(locator).text

    @allure.step("Принять alert")
    def accept_alert(self) -> str:
        alert = self.wait.until(EC.alert_is_present())
        text = alert.text
        alert.accept()
        return text