import allure


@allure.epic("UI Test Playground")
@allure.feature("Dynamic ID")
@allure.title("Кнопка находится по тексту, хотя её id меняется")
@allure.severity(allure.severity_level.NORMAL)
def test_button_found_despite_dynamic_id(dynamic_id_page):
    dynamic_id_page.open()
    first_id = dynamic_id_page.get_button_id()
    dynamic_id_page.click_button()

    dynamic_id_page.open()
    second_id = dynamic_id_page.get_button_id()
    dynamic_id_page.click_button()

    with allure.step(f"Сравнить id: '{first_id}' и '{second_id}'"):
        assert first_id != second_id, "id должен меняться между загрузками"
