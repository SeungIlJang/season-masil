import XCTest

final class SeasonStoreUITests: XCTestCase {
    private var app: XCUIApplication!
    override func setUpWithError() throws {
        continueAfterFailure = false
        app = XCUIApplication(bundleIdentifier: "com.seasonmasil.app")
        app.launch()
        let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let allow = springboard.alerts.buttons.matching(NSPredicate(format: "label CONTAINS %@ OR label CONTAINS %@", "사용하는 동안", "While Using")).firstMatch
        if allow.waitForExistence(timeout: 3) { allow.tap() }
        XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: 20))
        let data = app.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", "개 결과")).firstMatch
        XCTAssertTrue(data.waitForExistence(timeout: 40), "Live event results must finish loading")
        XCTAssertFalse(app.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", "예시 항목을 표시")).firstMatch.exists, "Store evidence must use official data, not sample fallback")
    }
    private func shot(_ name: String) {
        let image = XCTAttachment(screenshot: app.screenshot())
        image.name = name
        image.lifetime = .keepAlways
        add(image)
    }
    private func search(_ value: String) {
        let field = app.webViews.searchFields.firstMatch.exists ? app.webViews.searchFields.firstMatch : app.webViews.textFields.firstMatch
        XCTAssertTrue(field.waitForExistence(timeout: 10))
        field.tap()
        field.typeText(value)
        let done = app.toolbars.buttons.matching(NSPredicate(format: "label == %@ OR label == %@", "완료", "Done")).firstMatch
        if done.waitForExistence(timeout: 2) { done.tap() }
        let hide = app.keyboards.buttons.matching(NSPredicate(format: "label == %@ OR label == %@", "키보드 가리기", "Hide keyboard")).firstMatch
        if hide.exists { hide.tap() }
    }
    private func reveal(_ element: XCUIElement) {
        for _ in 0..<7 {
            if element.exists && element.isHittable { return }
            app.swipeUp()
        }
        XCTAssertTrue(element.isHittable, "Control should be reachable by scrolling")
    }
    func testFiltersAndNativeScreenshots() {
        shot("season-home")
        let autumn = app.buttons["가을"]
        reveal(autumn)
        autumn.tap()
        search("전시")
        let detail = app.links["상세 정보 보기"].firstMatch
        reveal(detail)
        XCTAssertTrue(detail.exists, "Autumn exhibition filter should yield official event cards")
        app.swipeUp()
        shot("season-results")
    }
    func testSearchFavoritePersistenceAndDetail() {
        let savedCount = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "♥ 저장")).firstMatch.label
        let count = Int(savedCount.components(separatedBy: CharacterSet.decimalDigits.inverted).joined()) ?? 0
        let expectedCount = "♥ 저장 \(count + 1)"
        let heading = app.links["모두의 시즌마실"].firstMatch
        if heading.exists { XCTAssertGreaterThanOrEqual(heading.frame.minY, 44, "Header must clear the status bar") }
        shot("season-home")
        search("전시")
        let save = app.buttons.matching(NSPredicate(format: "label == %@", "저장")).firstMatch
        reveal(save)
        XCTAssertTrue(save.exists)
        save.tap()
        XCTAssertTrue(app.buttons["저장 해제"].firstMatch.waitForExistence(timeout: 5))
        shot("season-results")
        app.terminate()
        app.launch()
        XCTAssertTrue(app.buttons.matching(NSPredicate(format: "label CONTAINS %@", expectedCount)).firstMatch.waitForExistence(timeout: 40), "Favorite count must survive process restart")
        let favorites = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", expectedCount)).firstMatch
        reveal(favorites)
        favorites.tap()
        let detail = app.links["상세 정보 보기"].firstMatch
        reveal(detail)
        detail.tap()
        // iOS 26 replaces Safari's Done text with an accessible Close button.
        let closePredicate = NSPredicate(format: "label IN %@", ["닫기", "Close", "완료", "Done"])
        let close = app.buttons.matching(closePredicate).firstMatch
        XCTAssertTrue(close.waitForExistence(timeout: 20), "Official event details should open in the native in-app browser")
        shot("season-official-detail")
        close.tap()
        XCTAssertTrue(close.waitForNonExistence(timeout: 10), "Native browser Done must dismiss the browser")
        XCTAssertTrue(app.buttons["저장 해제"].firstMatch.waitForExistence(timeout: 10), "Closing official details must return to the saved results")
    }
}
