// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title BugDiary
/// @notice Keeps what people learned from their bugs. Public lessons are stored as text. Private ones leave only a hash.
/// Nobody owns this contract. No tokens, no payments, nothing to withdraw.
contract BugDiary {
    struct Entry {
        address by;
        uint8 kind; // 0 to 7, the names live on the website
        uint32 minutesSpent;
        bool isPublic;
        string text; // "problem\ncause\nlesson", empty when private
        bytes32 textHash;
        uint64 at;
        uint32 sameHere;
    }

    uint8 public constant KINDS = 8;
    uint256 public constant MAX_TEXT = 400; // bytes, not letters
    uint256 public constant MAX_PAGE = 50;

    Entry[] public entries;
    mapping(address => uint256[]) private mine;
    mapping(uint256 => mapping(address => bool)) public said;
    /// The site stops showing these. The record itself can't be deleted from a chain.
    mapping(uint256 => bool) public hidden;
    uint256 public totalSameHere;

    event Kept(uint256 indexed id, address indexed by, uint8 kind, bool isPublic);
    event SameHere(uint256 indexed id, address indexed by);
    event Hidden(uint256 indexed id);

    error UnknownKind();
    error EmptyText();
    error TextTooLong();
    error PrivateTextMustStayHome();
    error WrongHash();
    error NoSuchEntry();
    error NotPublic();
    error YourOwn();
    error AlreadySaid();
    error NotYours();
    error AlreadyHidden();

    /// @notice Keep one lesson. For a private one, send an empty text and the hash of your salted text.
    function keep(uint8 kind, uint32 minutesSpent, bool isPublic, string calldata text, bytes32 textHash)
        external
        returns (uint256 id)
    {
        if (kind >= KINDS) revert UnknownKind();
        uint256 size = bytes(text).length;
        if (isPublic) {
            if (size == 0) revert EmptyText();
            if (size > MAX_TEXT) revert TextTooLong();
            if (keccak256(bytes(text)) != textHash) revert WrongHash();
        } else {
            if (size != 0) revert PrivateTextMustStayHome();
            if (textHash == bytes32(0)) revert WrongHash();
        }
        id = entries.length;
        entries.push(Entry(msg.sender, kind, minutesSpent, isPublic, text, textHash, uint64(block.timestamp), 0));
        mine[msg.sender].push(id);
        emit Kept(id, msg.sender, kind, isPublic);
    }

    /// @notice "I had this one too." Once per wallet, never on your own entry.
    function sameHere(uint256 id) external {
        if (id >= entries.length) revert NoSuchEntry();
        Entry storage e = entries[id];
        if (!e.isPublic || hidden[id]) revert NotPublic();
        if (e.by == msg.sender) revert YourOwn();
        if (said[id][msg.sender]) revert AlreadySaid();
        said[id][msg.sender] = true;
        e.sameHere++;
        totalSameHere++;
        emit SameHere(id, msg.sender);
    }

    /// @notice Ask the site to stop showing your entry. It stays on the chain for good.
    function hide(uint256 id) external {
        if (id >= entries.length) revert NoSuchEntry();
        if (entries[id].by != msg.sender) revert NotYours();
        if (hidden[id]) revert AlreadyHidden();
        hidden[id] = true;
        emit Hidden(id);
    }

    function entriesOf(address who) external view returns (uint256[] memory) {
        return mine[who];
    }

    function total() external view returns (uint256) {
        return entries.length;
    }

    /// @notice Several entries at once, so the site needs one call and not fifty. Ids that don't exist are left empty.
    function read(uint256[] calldata ids) external view returns (Entry[] memory list, bool[] memory gone) {
        uint256 n = ids.length > MAX_PAGE ? MAX_PAGE : ids.length;
        list = new Entry[](n);
        gone = new bool[](n);
        for (uint256 i; i < n; i++) {
            if (ids[i] >= entries.length) {
                gone[i] = true;
                continue;
            }
            list[i] = entries[ids[i]];
            gone[i] = hidden[ids[i]];
        }
    }
}
