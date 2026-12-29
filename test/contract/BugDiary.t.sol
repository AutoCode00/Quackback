// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Base} from "./Vm.sol";
import {BugDiary} from "../../contracts/BugDiary.sol";

contract BugDiaryTest is Base {
    BugDiary d;
    address constant ANA = address(0xA11CE);
    address constant BEN = address(0xB0B);
    string constant TEXT = "list was empty\nread it before it arrived\nask what a value is, not what it should be";

    event Kept(uint256 indexed id, address indexed by, uint8 kind, bool isPublic);
    event SameHere(uint256 indexed id, address indexed by);
    event Hidden(uint256 indexed id);

    function setUp() public {
        vm.warp(1_800_000_000);
        d = new BugDiary();
    }

    function pub(address who) internal returns (uint256) {
        vm.prank(who);
        return d.keep(0, 12, true, TEXT, keccak256(bytes(TEXT)));
    }

    function test_publicEntryIsKeptWhole() public {
        vm.expectEmit(true, true, true, true);
        emit Kept(0, ANA, 0, true);
        uint256 id = pub(ANA);
        (address by, uint8 kind, uint32 min, bool p, string memory t, bytes32 h, uint64 at, uint32 s) = d.entries(id);
        ok(by == ANA && kind == 0 && min == 12 && p && at == 1_800_000_000 && s == 0, "fields");
        ok(keccak256(bytes(t)) == h && h == keccak256(bytes(TEXT)), "text");
        eq(d.total(), 1, "total");
        eq(d.entriesOf(ANA).length, 1, "mine");
        eq(d.entriesOf(BEN).length, 0, "not his");
    }

    function test_privateEntryLeavesOnlyAHash() public {
        bytes32 h = keccak256("salt and text");
        vm.prank(ANA);
        uint256 id = d.keep(3, 1, false, "", h);
        (,,, bool p, string memory t, bytes32 got,,) = d.entries(id);
        ok(!p && bytes(t).length == 0 && got == h, "only the hash");
        vm.expectRevert(BugDiary.PrivateTextMustStayHome.selector);
        d.keep(3, 1, false, "oops", h);
        vm.expectRevert(BugDiary.WrongHash.selector);
        d.keep(3, 1, false, "", bytes32(0));
    }

    function test_wrongInputIsRefused() public {
        bytes32 h = keccak256(bytes(TEXT));
        vm.expectRevert(BugDiary.UnknownKind.selector);
        d.keep(8, 1, true, TEXT, h);
        vm.expectRevert(BugDiary.EmptyText.selector);
        d.keep(0, 1, true, "", keccak256(""));
        vm.expectRevert(BugDiary.WrongHash.selector);
        d.keep(0, 1, true, TEXT, bytes32(uint256(1)));
    }

    function test_fourHundredBytesAndNotOneMore() public {
        string memory t = string(new bytes(400));
        d.keep(0, 1, true, t, keccak256(bytes(t)));
        t = string(new bytes(401));
        vm.expectRevert(BugDiary.TextTooLong.selector);
        d.keep(0, 1, true, t, keccak256(bytes(t)));
    }

    function test_sameHereOncePerWalletAndNotYourOwn() public {
        uint256 id = pub(ANA);
        vm.expectEmit(true, true, true, true);
        emit SameHere(id, BEN);
        vm.prank(BEN);
        d.sameHere(id);
        vm.prank(BEN);
        vm.expectRevert(BugDiary.AlreadySaid.selector);
        d.sameHere(id);
        vm.prank(ANA);
        vm.expectRevert(BugDiary.YourOwn.selector);
        d.sameHere(id);
        (,,,,,,, uint32 s) = d.entries(id);
        eq(s, 1, "one");
        eq(d.totalSameHere(), 1, "sum");
        ok(d.said(id, BEN) && !d.said(id, ANA), "said");
        vm.expectRevert(BugDiary.NoSuchEntry.selector);
        d.sameHere(99);
    }

    function test_noSameHereOnPrivateOrHidden() public {
        vm.prank(ANA);
        uint256 a = d.keep(0, 1, false, "", keccak256("x"));
        vm.expectRevert(BugDiary.NotPublic.selector);
        d.sameHere(a);
        uint256 b = pub(ANA);
        vm.prank(ANA);
        d.hide(b);
        vm.expectRevert(BugDiary.NotPublic.selector);
        d.sameHere(b);
    }

    function test_onlyYouHideYourEntryOnceAndItStays() public {
        uint256 id = pub(ANA);
        vm.prank(BEN);
        vm.expectRevert(BugDiary.NotYours.selector);
        d.hide(id);
        vm.expectEmit(true, true, true, true);
        emit Hidden(id);
        vm.prank(ANA);
        d.hide(id);
        vm.prank(ANA);
        vm.expectRevert(BugDiary.AlreadyHidden.selector);
        d.hide(id);
        vm.expectRevert(BugDiary.NoSuchEntry.selector);
        d.hide(5);
        (,,,, string memory t,,,) = d.entries(id);
        ok(d.hidden(id) && bytes(t).length > 0, "record stays");
    }

    function test_readSeveralAtOnce() public {
        pub(ANA);
        pub(BEN);
        vm.prank(BEN);
        d.hide(1);
        uint256[] memory ids = new uint256[](3);
        ids[1] = 1;
        ids[2] = 77;
        (BugDiary.Entry[] memory l, bool[] memory gone) = d.read(ids);
        ok(l.length == 3 && l[0].by == ANA && l[1].by == BEN && l[2].by == address(0), "list");
        ok(!gone[0] && gone[1] && gone[2], "gone");
        (l,) = d.read(new uint256[](80));
        eq(l.length, 50, "page limit");
    }

    function test_takesNoMoney() public {
        vm.deal(address(this), 1 ether);
        (bool sent,) = address(d).call{value: 1}("");
        ok(!sent, "refused");
    }

    function testFuzz_keep(uint8 kind, uint32 min, bool p, bytes calldata raw, bytes32 h) public {
        string memory t = string(raw);
        bool good = kind < 8 && (p ? raw.length > 0 && raw.length <= 400 : raw.length == 0 && h != bytes32(0));
        try d.keep(kind, min, p, t, p ? keccak256(raw) : h) returns (uint256 id) {
            ok(good, "should fail");
            eq(d.total(), id + 1, "ids in order");
        } catch {
            ok(!good, "should pass");
            eq(d.total(), 0, "nothing kept");
        }
    }

    function testFuzz_countsMatch(address[12] calldata who) public {
        uint256 id = pub(ANA);
        uint256 n;
        for (uint256 i; i < who.length; i++) {
            vm.prank(who[i]);
            try d.sameHere(id) { n++; } catch {}
        }
        (,,,,,,, uint32 s) = d.entries(id);
        eq(s, n, "entry");
        eq(d.totalSameHere(), n, "sum");
    }
}
